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
 * The URL migrations should use.
 *
 * Throws with the actual remedy rather than letting Prisma report "Connection
 * url is empty", which names neither the variable nor the place to set it.
 */
export function migrationDatabaseUrl(): string {
  const direct = firstSet(DIRECT_KEYS);
  if (direct) return direct.url;

  const pooled = firstSet(POOLED_KEYS);

  if (!pooled) {
    throw new Error(
      "No database connection string is set, so migrations cannot run.\n" +
        `Set DATABASE_URL (pooled) and DIRECT_DATABASE_URL (direct).\n${WHERE_TO_SET}`,
    );
  }

  // A plain Postgres has only one URL and it is fine for migrations. A pooled
  // Neon URL is not: migrate deploy dies partway through with an advisory-lock
  // error that says nothing about the real cause.
  if (isPooledNeonUrl(pooled.url)) {
    throw new Error(
      `DIRECT_DATABASE_URL is not set, and ${pooled.key} points at a pooled ` +
        "endpoint (its host contains '-pooler'). Migrations cannot run " +
        "through PgBouncer.\nCopy the direct connection string from the Neon " +
        "dashboard — the same string without '-pooler' — into " +
        `DIRECT_DATABASE_URL.\n${WHERE_TO_SET}`,
    );
  }

  return pooled.url;
}
