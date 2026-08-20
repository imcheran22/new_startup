import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "@/generated/prisma/client";
import { appDatabaseUrl } from "@/lib/db-url";

/**
 * The database client.
 *
 * Created lazily, on the first actual query — not when this module is
 * imported. Next.js imports every route's module graph at build time to
 * collect page config, so an eager client would make `next build` fail on any
 * machine without DATABASE_URL set, including CI. Building and connecting are
 * separate concerns and this keeps them that way.
 *
 * One client per process, cached on `globalThis`. On Vercel a warm container
 * is reused across invocations, so this avoids opening a new pool each time;
 * in development it survives hot reloads.
 *
 * Two drivers, chosen from the connection string:
 *   - Neon hosts speak a WebSocket protocol that survives serverless cold
 *     starts, so production uses `@prisma/adapter-neon`.
 *   - A plain local Postgres (what `npm run db:start` gives you) speaks
 *     ordinary TCP, so development uses `@prisma/adapter-pg`.
 * Nothing else differs — the schema and queries are identical either way.
 */
function createPrismaClient(): PrismaClient {
  const connectionString = appDatabaseUrl();

  if (!connectionString) {
    throw new Error(
      "No database connection string is set. Locally: copy .env.example to " +
        ".env.local. On Vercel: add DATABASE_URL under Settings → " +
        "Environment Variables, ticking every environment you deploy — a " +
        "branch deployment is a Preview build and cannot see a variable " +
        "scoped to Production alone.",
    );
  }

  const isNeon = /neon\.(tech|build)/i.test(connectionString);
  const isDevelopment = process.env.NODE_ENV === "development";

  if (isNeon && typeof globalThis.WebSocket === "undefined") {
    // @neondatabase/serverless v1 talks WebSocket and picks up the global
    // constructor. Node 22 has one; Node 20 and below do not, and the failure
    // surfaces at query time as a bare "WebSocket is not defined" with nothing
    // pointing at the runtime version. package.json pins engines.node to >=22
    // so Vercel selects a runtime that has it — this is the guard for when
    // something overrides that.
    throw new Error(
      `This Node runtime (${process.version}) has no global WebSocket, which ` +
        "the Neon driver requires. Set the project's Node.js version to 22.x " +
        "(Vercel: Settings → General → Node.js Version).",
    );
  }

  const adapter = isNeon
    ? new PrismaNeon({ connectionString })
    : new PrismaPg({
        connectionString,
        // `npm run db:start` runs Prisma's local dev Postgres, which is
        // PGlite — an embedded engine that serves one connection at a time.
        // A page firing eight queries in a Promise.all otherwise kills the
        // connection mid-flight ("Connection terminated unexpectedly"), so in
        // development the pool is pinned to one and queries queue instead.
        //
        // This must key off the environment, not off the driver. Any
        // non-Neon Postgres in production — Supabase, Railway, RDS — also
        // lands on this adapter, and pinning *that* to a single connection
        // serialises every query the app makes under load.
        ...(isDevelopment ? { max: 1 } : {}),
        idleTimeoutMillis: 30_000,
        connectionTimeoutMillis: 15_000,
        keepAlive: true,
      });

  return new PrismaClient({
    adapter,
    log: isDevelopment ? ["warn", "error"] : ["error"],
  });
}

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function getClient(): PrismaClient {
  if (!globalForPrisma.prisma) {
    globalForPrisma.prisma = createPrismaClient();
  }
  return globalForPrisma.prisma;
}

/**
 * Behaves exactly like a PrismaClient. The proxy defers construction to the
 * first property access, which is what makes the laziness above invisible to
 * every call site.
 */
export const prisma = new Proxy({} as PrismaClient, {
  get(_target, property) {
    const client = getClient();
    const value = Reflect.get(client, property, client) as unknown;
    return typeof value === "function" ? value.bind(client) : value;
  },
});
