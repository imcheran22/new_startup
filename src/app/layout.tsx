import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Instrument_Serif } from "next/font/google";
import type { ReactNode } from "react";

import { SiteAnalytics } from "@/components/analytics";
import { BottomNav } from "@/components/shell/bottom-nav";
import { TopBar } from "@/components/shell/top-bar";
import { ThemeProvider } from "@/components/theme-provider";
import { getSessionUser } from "@/lib/authz";
import { missingCoreConfig } from "@/lib/db-url";
import { countUnreadMessages } from "@/lib/queries/messages";
import { publicEnv } from "@/lib/public-env";

import { SetupRequired } from "./setup-required";

import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const display = Instrument_Serif({
  variable: "--font-display",
  subsets: ["latin"],
  weight: "400",
});

export const metadata: Metadata = {
  title: {
    default: `${publicEnv.appName} — community marketplace & matrimony`,
    template: `%s · ${publicEnv.appName}`,
  },
  description:
    "A members-only marketplace, matrimony service and business directory for our community. Every member is vouched for by someone already inside.",
  robots: {
    // Member data (matrimony profiles, phone numbers) must never be indexed.
    // The public landing page opts back in explicitly.
    index: false,
    follow: false,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#faf8f5" },
    { media: "(prefers-color-scheme: dark)", color: "#100e0d" },
  ],
};

export default async function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  // Checked before anything queries or authenticates. A deployment missing the
  // database would otherwise 500 on the first query, and one missing
  // AUTH_SECRET would throw an opaque OAuth error at sign-in; this explains
  // itself instead. Costs one environment lookup once everything is set. The
  // proxy already redirects to /setup, so this is the belt to that braces —
  // it also covers any request that reaches a page without passing the proxy.
  const missing = missingCoreConfig();

  const user = missing === null ? await getSessionUser() : null;
  const unreadCount =
    user?.status === "ACTIVE" ? await countUnreadMessages(user.id) : 0;

  if (missing !== null) {
    return (
      <html lang="en" suppressHydrationWarning className="h-full">
        <body>
          <SetupRequired reason={missing} />
        </body>
      </html>
    );
  }

  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} ${display.variable} h-full`}
    >
      <body className="flex min-h-full flex-col">
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem
          disableTransitionOnChange
        >
          <TopBar
            user={user}
            appName={publicEnv.appName}
            unreadCount={unreadCount}
          />

          <main className="pb-safe flex-1 py-6 sm:py-10">{children}</main>

          {user?.status === "ACTIVE" ? <BottomNav /> : <SiteFooter />}
          <SiteAnalytics />
        </ThemeProvider>
      </body>
    </html>
  );
}

function SiteFooter() {
  return (
    <footer className="border-t border-line py-8 text-sm text-text-muted">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p>{publicEnv.appName} — a private community platform. Invite only.</p>
        <nav className="flex gap-5">
          <a href="/legal/terms" className="hover:text-text">
            Terms
          </a>
          <a href="/legal/privacy" className="hover:text-text">
            Privacy
          </a>
        </nav>
      </div>
    </footer>
  );
}
