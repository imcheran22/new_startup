import "dotenv/config";
import { defineConfig } from "prisma/config";

import { migrationDatabaseUrl } from "./src/lib/db-url";

/**
 * Prisma CLI configuration (migrations, studio, generate).
 *
 * The CLI must talk to Neon over a DIRECT connection, not the pooled one:
 * migrations use session-level statements that PgBouncer in transaction mode
 * rejects. The running app is the opposite — it uses the pooled URL via the
 * Neon driver adapter in src/lib/prisma.ts. See src/lib/db-url.ts for which
 * environment variables are accepted and why there is more than one spelling.
 */
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: migrationDatabaseUrl(),
    shadowDatabaseUrl: process.env["SHADOW_DATABASE_URL"],
  },
});
