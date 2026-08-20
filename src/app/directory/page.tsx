import { Globe, Phone, Store } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { Badge, VerifiedBadge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card, Container, EmptyState, PageHeader } from "@/components/ui/layout";
import { requireActiveMember } from "@/lib/authz";
import {
  getDirectoryFilterOptions,
  searchBusinesses,
} from "@/lib/queries/community";

import { DirectoryFilterBar } from "./filter-bar";

export const metadata: Metadata = { title: "Business directory" };

type SearchParams = Record<string, string | string[] | undefined>;

function one(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function DirectoryPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  await requireActiveMember("/directory");
  const params = await searchParams;

  const [businesses, options] = await Promise.all([
    searchBusinesses({
      categoryId: one(params.category),
      chapterId: one(params.chapter),
      query: one(params.q),
    }),
    getDirectoryFilterOptions(),
  ]);

  return (
    <Container width="wide" className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Community"
        title="Business directory"
        description="Businesses run by members. Verified entries have been checked by an admin."
        actions={
          <ButtonLink href="/directory/new" size="sm">
            Add your business
          </ButtonLink>
        }
      />

      <DirectoryFilterBar
        categories={options.categories}
        chapters={options.chapters}
      />

      {businesses.length === 0 ? (
        <EmptyState
          icon={<Store className="size-5" />}
          title="Nothing listed here yet"
          description="No businesses match those filters."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {businesses.map((business) => (
            <Card key={business.id} className="flex flex-col gap-3">
              <div className="flex items-start gap-3">
                <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand">
                  <Store className="size-5" aria-hidden />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1.5 font-medium">
                    <span className="truncate">{business.name}</span>
                    {business.verified ? (
                      <VerifiedBadge showLabel={false} />
                    ) : null}
                  </p>
                  <p className="text-xs text-text-muted">
                    {business.category.name}
                    {business.chapter ? ` · ${business.chapter.name}` : ""}
                  </p>
                </div>
              </div>

              {business.description ? (
                <p className="line-clamp-3 text-sm text-text-muted">
                  {business.description}
                </p>
              ) : null}

              <div className="mt-auto flex flex-wrap gap-2 pt-1">
                {business.phone ? (
                  <a
                    href={`tel:${business.phone}`}
                    className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-xs transition-colors hover:border-line-strong"
                  >
                    <Phone className="size-3" aria-hidden />
                    Call
                  </a>
                ) : null}
                {business.website ? (
                  <a
                    href={business.website}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-xs transition-colors hover:border-line-strong"
                  >
                    <Globe className="size-3" aria-hidden />
                    Website
                  </a>
                ) : null}
                <Link
                  href={`/marketplace/seller/${business.owner.id}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-xs transition-colors hover:border-line-strong"
                >
                  {business.owner.name}
                </Link>
              </div>

              {!business.verified ? (
                <Badge>Not yet verified by an admin</Badge>
              ) : null}
            </Card>
          ))}
        </div>
      )}
    </Container>
  );
}
