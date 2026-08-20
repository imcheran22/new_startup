import "dotenv/config";

import { resolveMigrationUrl } from "../src/lib/db-url";

/**
 * Preflight for `vercel-build`, run immediately before `prisma migrate deploy`.
 *
 * This exists as its own step because prisma.config.ts cannot be the one to
 * complain. Every CLI command loads that file, `prisma generate` included, and
 * generate runs as postinstall on a machine that may legitimately have no
 * database — so a config module that throws takes down `npm install` before
 * the build starts. Here the check runs only when something is genuinely about
 * to migrate, and the message names the variable and the place to set it
 * rather than leaving Prisma to report "Connection url is empty".
 */
const { problem } = resolveMigrationUrl();

if (problem) {
  console.error(`\nCannot run database migrations.\n\n${problem}\n`);
  process.exit(1);
}

console.log("Database connection string found; running migrations.");
