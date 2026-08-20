import "dotenv/config";
import { defineConfig } from "prisma/config";

/**
 * Prisma CLI configuration (migrations, studio, generate).
 *
 * The CLI must talk to Neon over a DIRECT connection, not the pooled one:
 * migrations use session-level statements that PgBouncer in transaction mode
 * rejects. The running app is the opposite — it uses the pooled URL via the
 * Neon driver adapter in src/lib/prisma.ts.
 */

/**
 * Pick the migration URL, and refuse the one combination that cannot work.
 *
 * Falling back to DATABASE_URL is right for a plain Postgres, where there is
 * only ever one URL. It is wrong for a *pooled* Neon URL: `prisma migrate
 * deploy` then runs against PgBouncer and dies partway through with an
 * advisory-lock error that says nothing about the real cause. Since
 * `vercel-build` runs migrate deploy on every deployment, that turns a missing
 * environment variable into a failed deploy with a misleading log. Name it.
 */
function migrationUrl(): string | undefined {
  const direct = process.env["DIRECT_DATABASE_URL"];
  if (direct) return direct;

  const pooled = process.env["DATABASE_URL"];
  if (pooled && /-pooler\./.test(pooled)) {
    throw new Error(
      "DIRECT_DATABASE_URL is not set, and DATABASE_URL points at a pooled " +
        "Neon endpoint (its host contains '-pooler'). Migrations cannot run " +
        "through PgBouncer. Copy the direct connection string from the Neon " +
        "dashboard — the same string without '-pooler' — into " +
        "DIRECT_DATABASE_URL.",
    );
  }

  return pooled;
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: migrationUrl(),
    shadowDatabaseUrl: process.env["SHADOW_DATABASE_URL"],
  },
});
