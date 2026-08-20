import { PackageSearch, Plus, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { VerifiedBadge } from "@/components/ui/badge";
import { ButtonLink, buttonClasses } from "@/components/ui/button";
import { Container, EmptyState, PageHeader } from "@/components/ui/layout";
import { requireActiveMember } from "@/lib/authz";
import { formatPrice, listingImageUrl } from "@/lib/display";
import {
  getMarketplaceFilterOptions,
  searchListings,
  type ListingFilters,
} from "@/lib/queries/marketplace";

import { MarketplaceFilterBar } from "./filter-bar";

export const metadata: Metadata = { title: "Marketplace" };

type SearchParams = Record<string, string | string[] | undefined>;

function one(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function toInt(value: string | undefined): number | undefined {
  if (!value) return undefined;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : undefined;
}

export default async function MarketplacePage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  await requireActiveMember("/marketplace");
  const params = await searchParams;

  const filters: ListingFilters = {
    categoryId: one(params.category),
    chapterId: one(params.chapter),
    tradeType: one(params.type) as ListingFilters["tradeType"],
    priceMin: toInt(one(params.priceMin)),
    priceMax: toInt(one(params.priceMax)),
    query: one(params.q),
    page: toInt(one(params.page)) ?? 1,
  };

  const [{ rows, total, page, pageCount }, options] = await Promise.all([
    searchListings(filters),
    getMarketplaceFilterOptions(),
  ]);

  const buildPageHref = (target: number): string => {
    const next = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      const single = one(value);
      if (single) next.set(key, single);
    }
    next.set("page", String(target));
    return `/marketplace?${next.toString()}`;
  };

  return (
    <Container width="wide" className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Marketplace"
        title="Buy, sell and trade within the community"
        description={`${total} ${total === 1 ? "item" : "items"} listed by members you can look up.`}
        actions={
          <ButtonLink href="/marketplace/new" size="sm">
            <Plus className="size-4" aria-hidden />
            New listing
          </ButtonLink>
        }
      />

      <p className="flex items-start gap-2 rounded-xl border border-line bg-bg-subtle px-4 py-3 text-sm text-text-muted">
        <ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden />
        This platform does not process payments. Arrange the exchange yourselves
        — meet somewhere public, see the item first, and never pay in advance.
      </p>

      <MarketplaceFilterBar
        categories={options.categories}
        chapters={options.chapters}
      />

      {rows.length === 0 ? (
        <EmptyState
          icon={<PackageSearch className="size-5" />}
          title="Nothing here yet"
          description="No listings match what you are looking for. Try clearing the filters, or list something yourself."
          action={
            <Link href="/marketplace/new" className={buttonClasses("primary")}>
              Create a listing
            </Link>
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
            {rows.map((listing) => (
              <Link
                key={listing.id}
                href={`/marketplace/${listing.id}`}
                className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-card transition-all duration-150 hover:border-line-strong hover:shadow-float"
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
                  ) : (
                    <div className="grid size-full place-items-center text-text-faint">
                      <PackageSearch className="size-8" aria-hidden />
                    </div>
                  )}
                </div>

                <div className="flex flex-1 flex-col gap-1 p-3.5">
                  <p className="line-clamp-2 text-sm font-medium tracking-tight">
                    {listing.title}
                  </p>
                  <p className="font-display text-lg text-brand">
                    {formatPrice(listing.priceMinor, listing.tradeType)}
                  </p>
                  <p className="mt-auto flex items-center gap-1 pt-1.5 text-xs text-text-faint">
                    <span className="truncate">{listing.seller.name}</span>
                    {listing.seller.communityVerified ? (
                      <VerifiedBadge showLabel={false} />
                    ) : null}
                  </p>
                  {listing.locationText ? (
                    <p className="text-xs text-text-faint">
                      {listing.locationText}
                    </p>
                  ) : null}
                </div>
              </Link>
            ))}
          </div>

          {pageCount > 1 ? (
            <nav
              aria-label="Pagination"
              className="flex items-center justify-center gap-3 pt-2"
            >
              {page > 1 ? (
                <Link
                  href={buildPageHref(page - 1)}
                  className={buttonClasses("secondary", "sm")}
                >
                  Previous
                </Link>
              ) : null}
              <span className="text-sm text-text-muted">
                Page {page} of {pageCount}
              </span>
              {page < pageCount ? (
                <Link
                  href={buildPageHref(page + 1)}
                  className={buttonClasses("secondary", "sm")}
                >
                  Next
                </Link>
              ) : null}
            </nav>
          ) : null}
        </>
      )}
    </Container>
  );
}
