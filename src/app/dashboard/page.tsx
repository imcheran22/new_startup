import {
  CalendarDays,
  Heart,
  MessageCircle,
  Plus,
  Store,
  UserCheck,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { Avatar } from "@/components/ui/avatar";
import { Badge, VerifiedBadge } from "@/components/ui/badge";
import { ButtonLink, buttonClasses } from "@/components/ui/button";
import { Card, Container } from "@/components/ui/layout";
import { respondToVouchAction } from "@/lib/actions/trust";
import { requireActiveMember } from "@/lib/authz";
import {
  formatEventDate,
  formatPrice,
  listingImageUrl,
} from "@/lib/display";
import { getDashboard } from "@/lib/queries/dashboard";
import { countUnreadMessages } from "@/lib/queries/messages";

export const metadata: Metadata = { title: "Home" };

export default async function DashboardPage() {
  const viewer = await requireActiveMember("/dashboard");

  const [data, unread] = await Promise.all([
    getDashboard(viewer.id),
    countUnreadMessages(viewer.id),
  ]);

  const firstName = viewer.name?.split(" ")[0] ?? "there";

  return (
    <Container className="flex flex-col gap-6">
      {/* ---- greeting ---- */}
      <header className="flex items-center gap-4">
        <Avatar
          name={viewer.name}
          seed={viewer.id}
          src={viewer.image}
          size="lg"
        />
        <div className="min-w-0">
          <h1 className="font-display text-3xl leading-tight">
            Hello, {firstName}
          </h1>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            {viewer.communityVerified ? (
              <VerifiedBadge />
            ) : (
              <Badge>Not yet verified</Badge>
            )}
          </div>
        </div>
      </header>

      {/* ---- things waiting on you ---- */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Link href="/matrimony/interests">
          <Card interactive className="h-full">
            <Heart className="size-5 text-brand" aria-hidden />
            <p className="mt-2 font-display text-2xl">
              {data.pendingInterests}
            </p>
            <p className="text-xs text-text-muted">Interests to answer</p>
          </Card>
        </Link>

        <Link href="/messages">
          <Card interactive className="h-full">
            <MessageCircle className="size-5 text-brand" aria-hidden />
            <p className="mt-2 font-display text-2xl">{unread}</p>
            <p className="text-xs text-text-muted">Unread messages</p>
          </Card>
        </Link>

        <Link href="/matrimony/interests">
          <Card interactive className="h-full">
            <UserCheck className="size-5 text-brand" aria-hidden />
            <p className="mt-2 font-display text-2xl">
              {data.acceptedInterests}
            </p>
            <p className="text-xs text-text-muted">Matches</p>
          </Card>
        </Link>

        <Link href="/marketplace">
          <Card interactive className="h-full">
            <Store className="size-5 text-brand" aria-hidden />
            <p className="mt-2 font-display text-2xl">{data.myListings}</p>
            <p className="text-xs text-text-muted">Your listings</p>
          </Card>
        </Link>
      </div>

      {/* ---- vouches waiting on you ---- */}
      {data.vouchRequests.length > 0 ? (
        <Card className="flex flex-col gap-4 border-brand/20 bg-brand-soft">
          <div>
            <h2 className="font-display text-xl">
              {data.vouchRequests.length === 1
                ? "Someone you invited is waiting"
                : `${data.vouchRequests.length} people you invited are waiting`}
            </h2>
            <p className="mt-1 text-sm text-text-muted">
              Confirm you actually know them from the community. This is what
              the whole platform rests on, so please only vouch for people you
              really do know.
            </p>
          </div>

          {data.vouchRequests.map((request) => (
            <div
              key={request.id}
              className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-3.5 sm:flex-row sm:items-center"
            >
              <Avatar
                name={request.vouchee.name}
                seed={request.vouchee.id}
                src={request.vouchee.image}
                size="md"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{request.vouchee.name}</p>
                {request.relationshipNote ? (
                  <p className="text-xs text-text-muted">
                    You noted: {request.relationshipNote}
                  </p>
                ) : null}
              </div>
              <div className="flex gap-2">
                <form action={respondToVouchAction}>
                  <input type="hidden" name="vouchId" value={request.id} />
                  <input type="hidden" name="decision" value="confirm" />
                  <button className={buttonClasses("primary", "sm")}>
                    I vouch for them
                  </button>
                </form>
                <form action={respondToVouchAction}>
                  <input type="hidden" name="vouchId" value={request.id} />
                  <input type="hidden" name="decision" value="decline" />
                  <button className={buttonClasses("secondary", "sm")}>
                    I do not know them
                  </button>
                </form>
              </div>
            </div>
          ))}
        </Card>
      ) : null}

      {/* ---- profile nudge ---- */}
      {!data.profile ? (
        <Card className="flex flex-col items-start gap-3">
          <h2 className="font-display text-xl">
            Create your matrimony profile
          </h2>
          <p className="text-sm text-text-muted">
            You can browse without one, but families are far more likely to
            respond when they can see who is asking.
          </p>
          <ButtonLink href="/matrimony/me">
            <Plus className="size-4" aria-hidden />
            Create profile
          </ButtonLink>
        </Card>
      ) : data.profile.completeness < 80 ? (
        <Card className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-xl">Finish your profile</h2>
            <span className="font-display text-2xl">
              {data.profile.completeness}%
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-bg-subtle">
            <div
              className="h-full rounded-full bg-brand transition-[width] duration-500"
              style={{ width: `${data.profile.completeness}%` }}
            />
          </div>
          <ButtonLink href="/matrimony/me" variant="secondary" size="sm">
            Continue
          </ButtonLink>
        </Card>
      ) : null}

      {/* ---- next event ---- */}
      {data.nextEvent ? (
        <Link href="/events">
          <Card interactive className="flex items-start gap-4">
            <div className="grid size-12 shrink-0 place-items-center rounded-xl bg-gold-soft text-gold">
              <CalendarDays className="size-5" aria-hidden />
            </div>
            <div className="min-w-0">
              <p className="text-xs tracking-wide text-text-muted uppercase">
                Next in the community
              </p>
              <p className="truncate font-medium">{data.nextEvent.title}</p>
              <p className="text-sm text-text-muted">
                {formatEventDate(data.nextEvent.startsAt)}
                {data.nextEvent.chapter
                  ? ` · ${data.nextEvent.chapter.name}`
                  : ""}
              </p>
            </div>
          </Card>
        </Link>
      ) : null}

      {/* ---- new in the marketplace ---- */}
      {data.recentListings.length > 0 ? (
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold tracking-tight text-text-muted uppercase">
              New in the marketplace
            </h2>
            <ButtonLink href="/marketplace" variant="ghost" size="sm">
              See all
            </ButtonLink>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {data.recentListings.map((listing) => (
              <Link
                key={listing.id}
                href={`/marketplace/${listing.id}`}
                className="group overflow-hidden rounded-2xl border border-line bg-surface transition-all hover:border-line-strong hover:shadow-float"
              >
                <div className="aspect-square overflow-hidden bg-bg-subtle">
                  {listing.images[0] ? (
                    // eslint-disable-next-line @next/next/no-img-element -- authorising route
                    <img
                      src={listingImageUrl(listing.images[0].id)}
                      alt=""
                      className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      loading="lazy"
                    />
                  ) : null}
                </div>
                <div className="p-3">
                  <p className="line-clamp-2 text-xs font-medium">
                    {listing.title}
                  </p>
                  <p className="mt-1 text-sm text-brand">
                    {formatPrice(listing.priceMinor, listing.tradeType)}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      ) : null}
    </Container>
  );
}
