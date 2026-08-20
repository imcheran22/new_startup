import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "@/generated/prisma/client";

/**
 * A single PrismaClient per process.
 *
 * On Vercel each serverless invocation may reuse a warm container, so caching
 * on `globalThis` avoids exhausting connections during development
 * hot-reloads and in production cold-start churn.
 *
 * Two drivers, picked from the connection string:
 *   - Neon hosts speak a WebSocket protocol that survives serverless cold
 *     starts, so production uses `@prisma/adapter-neon`.
 *   - A plain local Postgres (what `npm run db:start` gives you) speaks
 *     ordinary TCP, so development uses `@prisma/adapter-pg`.
 * Nothing else differs — the schema and queries are identical either way.
 */
function createPrismaClient(): PrismaClient {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error(
      "DATABASE_URL is not set. Copy .env.example to .env.local and fill it in.",
    );
  }

  const isNeon = /neon\.(tech|build)/i.test(connectionString);

  const adapter = isNeon
    ? new PrismaNeon({ connectionString })
    : new PrismaPg({
        connectionString,
        // `npm run db:start` runs Prisma's local dev Postgres, which is
        // PGlite — an embedded engine that serves one connection at a time.
        // A page firing eight queries in a Promise.all otherwise kills the
        // connection mid-flight ("Connection terminated unexpectedly"), so
        // the pool is pinned to one and queries queue instead. This costs a
        // little local latency and applies only to development; production
        // runs on Neon, which pools properly.
        max: 1,
        idleTimeoutMillis: 30_000,
        connectionTimeoutMillis: 15_000,
        keepAlive: true,
      });

  return new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });
}

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
