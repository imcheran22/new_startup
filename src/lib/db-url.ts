/**
 * Where the database connection strings come from.
 *
 * Two things make this more than `process.env.DATABASE_URL`.
 *
 * First, the names differ by how the database was attached. Setting the
 * variables by hand gives you DATABASE_URL and DIRECT_DATABASE_URL, but the
 * Neon integration provisions DATABASE_URL and DATABASE_URL_UNPOOLED, and
 * Vercel Postgres provisions POSTGRES_PRISMA_URL and POSTGRES_URL_NON_POOLING.
 * Accepting all three spellings means a database attached through an
 * integration works with no further configuration.
 *
 * Second, pooled and direct connections are not interchangeable. The running
 * app wants the pooled URL. Migrations must have the direct one: they use
 * session-level statements that PgBouncer in transaction mode rejects, and
 * `vercel-build` runs `prisma migrate deploy` on every deployment, so getting
 * this wrong fails the deploy rather than one request.
 *
 * Imported by both `prisma.config.ts` (the CLI) and `src/lib/prisma.ts` (the
 * app), so it must stay dependency-free — no imports, no `server-only`.
 */

/** Pooled connection, for the running app. First match wins. */
const POOLED_KEYS = [
  "DATABASE_URL",
  "POSTGRES_PRISMA_URL",
  "POSTGRES_URL",
] as const;

/** Direct connection, for migrations. First match wins. */
const DIRECT_KEYS = [
  "DIRECT_DATABASE_URL",
  "DATABASE_URL_UNPOOLED",
  "POSTGRES_URL_NON_POOLING",
] as const;

function firstSet(keys: readonly string[]): { key: string; url: string } | null {
  for (const key of keys) {
    const url = process.env[key];
    if (url && url.length > 0) return { key, url };
  }
  return null;
}

/** True for a Neon endpoint that routes through PgBouncer. */
export function isPooledNeonUrl(url: string): boolean {
  return /-pooler\./.test(url);
}

const WHERE_TO_SET =
  "Locally: copy .env.example to .env.local. On Vercel: Settings → " +
  "Environment Variables — and tick every environment you deploy, not just " +
  "Production. A branch deployment is a Preview build and cannot see a " +
  "variable scoped to Production alone.";

/**
 * The URL the running app should use. Returns null rather than throwing so
 * that importing this module never breaks a build; the caller decides.
 */
export function appDatabaseUrl(): string | null {
  return firstSet(POOLED_KEYS)?.url ?? null;
}

/**
 * What core configuration, if any, is missing for the app to run at all.
 *
 * The database and AUTH_SECRET are both hard requirements: without the first
 * every page 500s on its first query, and without the second Auth.js throws a
 * `Configuration` error the moment anyone tries to sign in — surfacing as an
 * opaque "There was a problem with the server configuration" from the OAuth
 * callback, with nothing pointing at the cause. Rather than let either fail at
 * the point of use, `src/proxy.ts` checks this first and shows the setup
 * screen, which names exactly what to set.
 *
 * AUTH_SECRET is read by name here because that is the name Auth.js itself
 * reads; a value under any other spelling would satisfy this check but not
 * Auth.js, so only the real name counts.
 */
export function missingCoreConfig(): "database" | "auth-secret" | null {
  if (appDatabaseUrl() === null) return "database";
  if (!process.env.AUTH_SECRET || process.env.AUTH_SECRET.length === 0) {
    return "auth-secret";
  }
  return null;
}

export type MigrationUrl =
  | { url: string; problem: null }
  | { url: null; problem: string };

/**
 * The URL migrations should use, or a description of why there isn't one.
 *
 * This reports rather than throws, and that is the whole point. Every Prisma
 * CLI command loads prisma.config.ts, including `prisma generate` — which runs
 * as postinstall and needs no database whatsoever. A config module that throws
 * on a missing connection string therefore breaks `npm install` itself, long
 * before anything wants to connect. The loud failure belongs to the commands
 * that actually migrate: see scripts/check-db-env.ts, run by `vercel-build`.
 */
export function resolveMigrationUrl(): MigrationUrl {
  const direct = firstSet(DIRECT_KEYS);
  if (direct) return { url: direct.url, problem: null };

  const pooled = firstSet(POOLED_KEYS);

  if (!pooled) {
    return {
      url: null,
      problem:
        "No database connection string is set, so migrations cannot run.\n" +
        `Set DATABASE_URL (pooled) and DIRECT_DATABASE_URL (direct).\n${WHERE_TO_SET}`,
    };
  }

  // A plain Postgres has only one URL and it is fine for migrations. A pooled
  // Neon URL is not: migrate deploy dies partway through with an advisory-lock
  // error that says nothing about the real cause.
  if (isPooledNeonUrl(pooled.url)) {
    return {
      url: null,
      problem:
        `DIRECT_DATABASE_URL is not set, and ${pooled.key} points at a pooled ` +
        "endpoint (its host contains '-pooler'). Migrations cannot run " +
        "through PgBouncer.\nCopy the direct connection string from the Neon " +
        "dashboard — the same string without '-pooler' — into " +
        `DIRECT_DATABASE_URL.\n${WHERE_TO_SET}`,
    };
  }

  return { url: pooled.url, problem: null };
}
