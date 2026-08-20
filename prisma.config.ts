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
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: process.env["DIRECT_DATABASE_URL"] ?? process.env["DATABASE_URL"],
    shadowDatabaseUrl: process.env["SHADOW_DATABASE_URL"],
  },
});
