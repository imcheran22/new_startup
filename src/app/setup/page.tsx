import { redirect } from "next/navigation";

import { appDatabaseUrl } from "@/lib/db-url";

import { SetupRequired } from "../setup-required";

export const metadata = { title: "Setup required" };

/**
 * Where `src/proxy.ts` sends every request while no database is configured.
 *
 * Once one is, this page stops being reachable on its own terms: the proxy no
 * longer redirects here, and anyone who kept the URL open is sent to the site.
 */
export default async function SetupPage() {
  if (appDatabaseUrl() !== null) redirect("/");

  return <SetupRequired />;
}
