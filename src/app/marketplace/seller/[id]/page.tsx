import { PackageSearch, Star } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Avatar } from "@/components/ui/avatar";
import { Badge, VerifiedBadge } from "@/components/ui/badge";
import { Card, Container, EmptyState } from "@/components/ui/layout";
import { requireActiveMember } from "@/lib/authz";
import {
  formatPrice,
  formatRelativeTime,
  listingImageUrl,
} from "@/lib/display";
import { getSellerPage } from "@/lib/queries/marketplace";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Seller" };

function Stars({ value }: { value: number }) {
  return (
    <span className="flex gap-0.5" aria-label={`${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          className={cn(
            "size-3.5",
            n <= value ? "fill-gold text-gold" : "text-line-strong",
          )}
          aria-hidden
        />
      ))}
    </span>
  );
}

export default async function SellerPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireActiveMember();
  const { id } = await params;

  const data = await getSellerPage(id);
  if (!data) notFound();

  const { seller, listings, stats, reviews } = data;
  const active = listings.filter((l) => l.status === "ACTIVE");
  const past = listings.filter((l) => l.status !== "ACTIVE");

  return (
    <Container className="flex flex-col gap-6">
      <Card className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <Avatar name={seller.name} seed={seller.id} src={seller.image} size="xl" />

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-display text-2xl sm:text-3xl">{seller.name}</h1>
            {seller.communityVerified ? <VerifiedBadge /> : null}
          </div>
          <p className="mt-1 text-sm text-text-muted">
            {seller.chapter ? `${seller.chapter.name} · ` : ""}
            Member since{" "}
            {new Intl.DateTimeFormat("en-IN", {
              month: "long",
              year: "numeric",
            }).format(seller.createdAt)}
          </p>

          <div className="mt-3 flex flex-wrap gap-2">
            {stats.ratingAverage ? (
              <Badge tone="gold">
                <Star className="size-3 fill-current" aria-hidden />
                {stats.ratingAverage.toFixed(1)} from {stats.ratingCount}{" "}
                {stats.ratingCount === 1 ? "deal" : "deals"}
              </Badge>
            ) : (
              <Badge>No ratings yet</Badge>
            )}
            <Badge>{stats.activeListings} listed now</Badge>
            <Badge>{stats.soldListings} completed</Badge>
          </div>
        </div>
      </Card>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold tracking-tight text-text-muted uppercase">
          Currently listed ({active.length})
        </h2>

        {active.length === 0 ? (
          <EmptyState
            icon={<PackageSearch className="size-5" />}
            title="Nothing listed right now"
          />
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
            {active.map((listing) => (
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
                  <p className="line-clamp-2 text-sm font-medium">
                    {listing.title}
                  </p>
                  <p className="mt-1 text-sm text-brand">
                    {formatPrice(listing.priceMinor, listing.tradeType)}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {reviews.length > 0 ? (
        <section className="flex flex-col gap-3">
          <h2 className="text-sm font-semibold tracking-tight text-text-muted uppercase">
            What members said
          </h2>
          {reviews.map((review) => (
            <Card key={review.id} className="flex flex-col gap-2">
              <div className="flex items-center gap-3">
                <Avatar
                  name={review.rater.name}
                  seed={review.rater.id}
                  size="sm"
                />
                <span className="text-sm font-medium">{review.rater.name}</span>
                <Stars value={review.stars} />
                <span className="ml-auto text-xs text-text-faint">
                  {formatRelativeTime(review.createdAt)}
                </span>
              </div>
              {review.comment ? (
                <p className="text-sm text-text-muted">{review.comment}</p>
              ) : null}
            </Card>
          ))}
        </section>
      ) : null}

      {past.length > 0 ? (
        <section className="flex flex-col gap-3">
          <h2 className="text-sm font-semibold tracking-tight text-text-muted uppercase">
            Previously
          </h2>
          <ul className="flex flex-wrap gap-2">
            {past.map((listing) => (
              <li key={listing.id}>
                <Badge>{listing.title}</Badge>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </Container>
  );
}
