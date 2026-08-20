import { ArrowRight, Heart, Store, Users } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { ButtonLink } from "@/components/ui/button";
import { Card, Container } from "@/components/ui/layout";
import { getSessionUser } from "@/lib/authz";
import { getCommunityStats } from "@/lib/queries/community";
import { publicEnv } from "@/lib/public-env";

/**
 * The public front door — where the wedding-card QR code lands.
 *
 * This is the one page that opts back in to search indexing, and the one
 * place community numbers are shown to someone who is not a member. The
 * counts are deliberately coarse: a visitor learns the place is alive,
 * and nothing at all about who is in it.
 */
export const metadata: Metadata = {
  title: `${publicEnv.appName} — a community you are vouched into`,
  robots: { index: true, follow: true },
};

// The numbers should look current without hammering the database on every
// scan; a minute is plenty fresh for a landing page.
export const revalidate = 60;

const PILLARS = [
  {
    icon: Heart,
    title: "Matrimony",
    body: "Profiles from inside the community. Photos and horoscopes stay private until both families say yes.",
  },
  {
    icon: Store,
    title: "Marketplace",
    body: "Buy, sell and trade with people whose names and families are known. No anonymous sellers.",
  },
  {
    icon: Users,
    title: "Directory & events",
    body: "Community-owned businesses and local chapter gatherings, all in one place.",
  },
];

export default async function HomePage() {
  const [user, stats] = await Promise.all([
    getSessionUser(),
    getCommunityStats(),
  ]);

  const numbers = [
    { value: stats.members, label: "members" },
    { value: stats.listings, label: "things for sale" },
    { value: stats.matches, label: "matches made" },
    { value: stats.businesses, label: "businesses listed" },
  ];

  return (
    <>
      <Container width="wide">
        <section className="py-10 sm:py-20">
          <p className="text-xs font-semibold tracking-[0.2em] text-brand uppercase">
            Invite only
          </p>

          <h1 className="mt-4 max-w-3xl font-display text-4xl leading-[1.05] text-balance sm:text-6xl">
            A community you are vouched into, not one you sign up for.
          </h1>

          <p className="mt-5 max-w-xl text-base leading-relaxed text-text-muted sm:text-lg">
            {publicEnv.appName} is a marketplace, a matrimony service and a
            business directory for one community. Every member was let in by
            someone already inside, and their name stays attached.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            {user ? (
              <ButtonLink href="/dashboard" size="lg">
                Go to your home
                <ArrowRight className="size-4" aria-hidden />
              </ButtonLink>
            ) : (
              <>
                <ButtonLink href="/invite" size="lg">
                  I have an invite code
                  <ArrowRight className="size-4" aria-hidden />
                </ButtonLink>
                <ButtonLink href="/signin" size="lg" variant="secondary">
                  Sign in
                </ButtonLink>
              </>
            )}
          </div>
        </section>

        {/* ---- live numbers ---- */}
        <section
          aria-label="Community at a glance"
          className="grid grid-cols-2 gap-3 sm:grid-cols-4"
        >
          {numbers.map((item) => (
            <Card key={item.label} className="text-center">
              <p className="font-display text-4xl text-brand">{item.value}</p>
              <p className="mt-1 text-xs text-text-muted">{item.label}</p>
            </Card>
          ))}
        </section>

        {stats.chapters.length > 0 ? (
          <p className="mt-4 text-center text-sm text-text-muted">
            Active in{" "}
            {stats.chapters
              .slice(0, 6)
              .map((chapter) => chapter.name)
              .join(", ")}
            {stats.chapters.length > 6
              ? ` and ${stats.chapters.length - 6} more`
              : ""}
            .
          </p>
        ) : null}

        {/* ---- pillars ---- */}
        <section className="mt-16 grid gap-4 sm:grid-cols-3">
          {PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <Card key={pillar.title} className="flex flex-col gap-3">
                <div className="grid size-11 place-items-center rounded-xl bg-brand-soft text-brand">
                  <Icon className="size-5" aria-hidden />
                </div>
                <h2 className="font-display text-xl">{pillar.title}</h2>
                <p className="text-sm leading-relaxed text-text-muted">
                  {pillar.body}
                </p>
              </Card>
            );
          })}
        </section>

        {/* ---- how you get in ---- */}
        <section className="mt-16 rounded-2xl border border-line bg-surface p-6 sm:p-10">
          <h2 className="font-display text-2xl sm:text-3xl">
            Why there is no signup button
          </h2>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-text-muted">
            Open platforms have a fake-profile problem and a nobody-is-
            accountable problem. Here, a member gives you a code, confirms in
            writing that they know you, and an admin approves you. Three people
            stand behind every account — which is what makes it safe to share
            family details and meet a stranger to buy something.
          </p>
          <div className="mt-6">
            <ButtonLink href="/invite" variant="secondary">
              See how joining works
            </ButtonLink>
          </div>
        </section>

        <p className="mt-10 text-sm text-text-muted">
          By joining you agree to our{" "}
          <Link href="/legal/terms" className="underline underline-offset-4">
            terms
          </Link>{" "}
          and{" "}
          <Link href="/legal/privacy" className="underline underline-offset-4">
            privacy policy
          </Link>
          .
        </p>
      </Container>
    </>
  );
}
