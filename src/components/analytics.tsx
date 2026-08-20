import { Analytics } from "@vercel/analytics/next";

/**
 * Page-view analytics — OFF by default.
 *
 * This app handles matrimonial and family data, so no third-party script runs
 * unless it is switched on deliberately: set NEXT_PUBLIC_ANALYTICS="on".
 *
 * Vercel Analytics is included free with Vercel hosting and is cookie-less —
 * it counts page views, not people. Even so, it is your call, not a default.
 * Turning it on will mean URLs are sent to Vercel; matrimony profile URLs
 * contain a profile id, so consider whether that is acceptable first.
 */
export function SiteAnalytics() {
  if (process.env.NEXT_PUBLIC_ANALYTICS !== "on") return null;
  return <Analytics />;
}
