import "dotenv/config";

import { spawnSync } from "node:child_process";

import { resolveMigrationUrl } from "../src/lib/db-url";

/**
 * Apply migrations during `vercel-build`, or explain why we are not.
 *
 * The rule this encodes: a deployment should not fail because runtime
 * configuration is absent. A first deploy usually happens before the database
 * exists — someone wants a URL to look at before they go and create a Neon
 * project — and failing the build at that point leaves them with nothing to
 * look at and a log to decipher. So:
 *
 *   no connection string at all  → skip migrations, let the build succeed.
 *                                  The app boots and every page renders the
 *                                  setup screen in src/app/layout.tsx, which
 *                                  says what to set. Nothing is silently
 *                                  broken; it is visibly unconfigured.
 *
 *   a string that cannot migrate → fail. This is not an unconfigured project,
 *                                  it is a misconfigured one: someone has set
 *                                  a pooled Neon URL and no direct one, and
 *                                  quietly skipping would deploy an app whose
 *                                  tables are missing or stale.
 *
 *   a usable string              → migrate, and fail the build if that fails.
 */
const { url, problem } = resolveMigrationUrl();

if (!url) {
  const noDatabaseAtAll = problem?.startsWith("No database connection string");

  if (noDatabaseAtAll) {
    console.warn(
      "\n  Skipping database migrations: no connection string is set.\n" +
        "  The build will continue and the site will deploy, but every page\n" +
        "  will show the setup screen until a database is configured.\n\n" +
        `${problem}\n`,
    );
    process.exit(0);
  }

  console.error(`\nCannot run database migrations.\n\n${problem}\n`);
  process.exit(1);
}

const result = spawnSync("prisma", ["migrate", "deploy"], {
  stdio: "inherit",
  shell: process.platform === "win32",
});

process.exit(result.status ?? 1);
