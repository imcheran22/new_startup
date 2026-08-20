import { redirect } from "next/navigation";

import { missingCoreConfig } from "@/lib/db-url";

import { SetupRequired } from "../setup-required";

export const metadata = { title: "Setup required" };

/**
 * Where `src/proxy.ts` sends every request while core configuration is missing.
 *
 * Once it is all present this page stops being reachable on its own terms: the
 * proxy no longer redirects here, and anyone who kept the URL open is sent to
 * the site.
 */
export default async function SetupPage() {
  const missing = missingCoreConfig();
  if (missing === null) redirect("/");

  return <SetupRequired reason={missing} />;
}
