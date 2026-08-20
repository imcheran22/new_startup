import {
  MapPin,
  MessageCircle,
  PackageSearch,
  ShieldCheck,
  Star,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ReportButton } from "@/components/report-button";
import { Avatar } from "@/components/ui/avatar";
import { Badge, VerifiedBadge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Card, Container } from "@/components/ui/layout";
import {
  markListingSoldAction,
  reopenListingAction,
  startEnquiryAction,
} from "@/lib/actions/marketplace";
import { requireActiveMember } from "@/lib/authz";
import {
  formatPrice,
  formatRelativeTime,
  listingImageUrl,
  TRADE_TYPE_LABELS,
} from "@/lib/display";
import { getListing } from "@/lib/queries/marketplace";

import { RatingForm } from "./rating-form";

export const metadata: Metadata = { title: "Listing" };

export default async function ListingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const viewer = await requireActiveMember();
  const { id } = await params;

  const listing = await getListing(id, viewer.id);
  if (!listing) notFound();

  const closed = listing.status === "SOLD" || listing.status === "TRADED";
  const canRate = closed && !listing.viewerHasRated;

  return (
    <Container className="flex flex-col gap-6">
      <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_320px]">
        {/* ---- images ---- */}
        <div className="flex flex-col gap-3">
          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-line bg-bg-subtle">
            {listing.images[0] ? (
              // eslint-disable-next-line @next/next/no-img-element -- authorising route
              <img
                src={listingImageUrl(listing.images[0].id)}
                alt={listing.title}
                className="size-full object-cover"
              />
            ) : (
              <div className="grid size-full place-items-center text-text-faint">
                <PackageSearch className="size-10" aria-hidden />
              </div>
            )}

            {closed ? (
              <div className="absolute inset-0 grid place-items-center bg-black/45">
                <span className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-black">
                  {listing.status === "TRADED" ? "Traded" : "Sold"}
                </span>
              </div>
            ) : null}
          </div>

          {listing.images.length > 1 ? (
            <div className="grid grid-cols-4 gap-2">
              {listing.images.slice(1).map((image) => (
                <div
                  key={image.id}
                  className="aspect-square overflow-hidden rounded-xl border border-line bg-bg-subtle"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- authorising route */}
                  <img
                    src={listingImageUrl(image.id)}
                    alt=""
                    className="size-full object-cover"
                    loading="lazy"
                  />
                </div>
              ))}
            </div>
          ) : null}
        </div>

        {/* ---- details ---- */}
        <div className="flex flex-col gap-4">
          <div>
            <div className="mb-2 flex flex-wrap gap-2">
              <Badge tone="brand">{TRADE_TYPE_LABELS[listing.tradeType]}</Badge>
              <Badge>{listing.category.name}</Badge>
              {listing.negotiable ? <Badge>Negotiable</Badge> : null}
            </div>

            <h1 className="font-display text-2xl leading-tight sm:text-3xl">
              {listing.title}
            </h1>

            <p className="mt-2 font-display text-3xl text-brand">
              {formatPrice(listing.priceMinor, listing.tradeType)}
            </p>

            <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-text-faint">
              {listing.locationText ? (
                <span className="flex items-center gap-1">
                  <MapPin className="size-3" aria-hidden />
                  {listing.locationText}
                </span>
              ) : null}
              <span>Listed {formatRelativeTime(listing.createdAt)}</span>
              <span>{listing.viewCount} views</span>
            </p>
          </div>

          {/* ---- seller ---- */}
          <Link
            href={`/marketplace/seller/${listing.seller.id}`}
            className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-3.5 transition-colors hover:border-line-strong"
          >
            <Avatar
              name={listing.seller.name}
              seed={listing.seller.id}
              src={listing.seller.image}
              size="md"
            />
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-1.5">
                <span className="truncate font-medium">
                  {listing.seller.name}
                </span>
                {listing.seller.communityVerified ? (
                  <VerifiedBadge showLabel={false} />
                ) : null}
              </span>
              <span className="block text-xs text-text-muted">
                {listing.sellerStats.ratingAverage
                  ? `${listing.sellerStats.ratingAverage.toFixed(1)} ★ from ${listing.sellerStats.ratingCount} ${listing.sellerStats.ratingCount === 1 ? "deal" : "deals"}`
                  : "No ratings yet"}
                {listing.seller.chapter
                  ? ` · ${listing.seller.chapter.name}`
                  : ""}
              </span>
            </span>
          </Link>

          {/* ---- actions ---- */}
          {listing.isSeller ? (
            <Card className="flex flex-col gap-3">
              <p className="text-sm font-medium">This is your listing</p>
              {closed ? (
                <form action={reopenListingAction}>
                  <input type="hidden" name="listingId" value={listing.id} />
                  <button className={buttonClasses("secondary", "md", "w-full")}>
                    Relist it
                  </button>
                </form>
              ) : (
                <form action={markListingSoldAction}>
                  <input type="hidden" name="listingId" value={listing.id} />
                  <button className={buttonClasses("primary", "md", "w-full")}>
                    Mark as {listing.tradeType === "TRADE" ? "traded" : "sold"}
                  </button>
                </form>
              )}
              <p className="text-xs text-text-muted">
                Marking it complete lets both of you rate the exchange.
              </p>
            </Card>
          ) : closed ? (
            <Card>
              <p className="text-sm text-text-muted">
                This item is no longer available.
              </p>
            </Card>
          ) : listing.conversation ? (
            <Link
              href={`/messages/${listing.conversation.id}`}
              className={buttonClasses("primary", "lg", "w-full")}
            >
              <MessageCircle className="size-4" aria-hidden />
              Continue your conversation
            </Link>
          ) : (
            <form action={startEnquiryAction}>
              <input type="hidden" name="listingId" value={listing.id} />
              <button className={buttonClasses("primary", "lg", "w-full")}>
                <MessageCircle className="size-4" aria-hidden />
                Message the seller
              </button>
            </form>
          )}

          <p className="flex items-start gap-2 text-xs text-text-muted">
            <ShieldCheck className="mt-0.5 size-3.5 shrink-0" aria-hidden />
            No payment goes through this platform. Meet in person, check the
            item, and pay directly.
          </p>
        </div>
      </div>

      <Card>
        <h2 className="font-display text-xl">Description</h2>
        <p className="mt-2 text-sm leading-relaxed whitespace-pre-line text-text-muted">
          {listing.description}
        </p>
        {listing.tradeWanted ? (
          <p className="mt-4 rounded-xl border border-line bg-bg-subtle px-4 py-3 text-sm">
            <span className="font-medium">Looking to trade for: </span>
            {listing.tradeWanted}
          </p>
        ) : null}
      </Card>

      {!listing.isSeller ? (
        <div className="flex justify-center">
          <ReportButton
            targetType="LISTING"
            targetId={listing.id}
            label="Report this listing"
          />
        </div>
      ) : null}

      {canRate ? (
        <Card>
          <h2 className="flex items-center gap-2 font-display text-xl">
            <Star className="size-5 text-gold" aria-hidden />
            How did it go?
          </h2>
          <p className="mt-1 mb-4 text-sm text-text-muted">
            Ratings only come from people who actually completed this deal, so
            they mean something here.
          </p>
          <RatingForm listingId={listing.id} />
        </Card>
      ) : null}
    </Container>
  );
}
