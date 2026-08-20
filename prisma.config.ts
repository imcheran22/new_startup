import "dotenv/config";
import { defineConfig } from "prisma/config";

import { resolveMigrationUrl } from "./src/lib/db-url";

/**
 * Prisma CLI configuration (migrations, studio, generate).
 *
 * The CLI must talk to Neon over a DIRECT connection, not the pooled one:
 * migrations use session-level statements that PgBouncer in transaction mode
 * rejects. The running app is the opposite — it uses the pooled URL via the
 * Neon driver adapter in src/lib/prisma.ts. See src/lib/db-url.ts for which
 * environment variables are accepted and why there is more than one spelling.
 *
 * A missing URL is left as undefined here rather than raised. Every CLI
 * command loads this file, `prisma generate` included, and that one runs as
 * postinstall with no database in sight — raising here breaks `npm install`.
 * `vercel-build` runs scripts/check-db-env.ts first, which is where a missing
 * connection string is reported, with the remedy, before migrations start.
 */
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: resolveMigrationUrl().url ?? undefined,
    shadowDatabaseUrl: process.env["SHADOW_DATABASE_URL"],
  },
});
