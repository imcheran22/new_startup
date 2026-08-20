import { Heart, SlidersHorizontal } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { ProfileCard } from "@/components/matrimony/profile-card";
import { ButtonLink, buttonClasses } from "@/components/ui/button";
import { Container, EmptyState, PageHeader } from "@/components/ui/layout";
import { requireActiveMember } from "@/lib/authz";
import { prisma } from "@/lib/prisma";
import {
  getFilterOptions,
  searchProfiles,
  type MatrimonyFilters,
} from "@/lib/queries/matrimony";

import { MatrimonyFilterBar } from "./filter-bar";

export const metadata: Metadata = { title: "Matrimony" };

type SearchParams = Record<string, string | string[] | undefined>;

function one(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function toInt(value: string | undefined): number | undefined {
  if (!value) return undefined;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : undefined;
}

export default async function MatrimonyPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const viewer = await requireActiveMember("/matrimony");
  const params = await searchParams;

  const me = await prisma.user.findUnique({
    where: { id: viewer.id },
    select: { gender: true, profile: { select: { id: true } } },
  });

  // Default to showing the opposite gender, which is what almost everyone
  // wants, while still allowing it to be changed.
  const genderParam = one(params.gender);
  const defaultGender =
    me?.gender === "MALE" ? "FEMALE" : me?.gender === "FEMALE" ? "MALE" : undefined;

  const filters: MatrimonyFilters = {
    gender:
      genderParam === "ANY"
        ? undefined
        : ((genderParam as MatrimonyFilters["gender"]) ?? defaultGender),
    ageMin: toInt(one(params.ageMin)),
    ageMax: toInt(one(params.ageMax)),
    educationLevel: one(params.education) as MatrimonyFilters["educationLevel"],
    subCommunity: one(params.subCommunity),
    chapterId: one(params.chapter),
    query: one(params.q),
    page: toInt(one(params.page)) ?? 1,
  };

  const [{ rows, total, page, pageCount }, options] = await Promise.all([
    searchProfiles(viewer.id, filters),
    getFilterOptions(),
  ]);

  const buildPageHref = (target: number): string => {
    const next = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      const single = one(value);
      if (single) next.set(key, single);
    }
    next.set("page", String(target));
    return `/matrimony?${next.toString()}`;
  };

  return (
    <Container width="wide" className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Matrimony"
        title="Find an alliance within the community"
        description={`${total} ${total === 1 ? "profile" : "profiles"} you can browse. Every one belongs to a vouched-for member.`}
        actions={
          <>
            <ButtonLink href="/matrimony/interests" variant="secondary" size="sm">
              Interests
            </ButtonLink>
            <ButtonLink href="/matrimony/me" size="sm">
              {me?.profile ? "My profile" : "Create profile"}
            </ButtonLink>
          </>
        }
      />

      <MatrimonyFilterBar
        chapters={options.chapters}
        subCommunities={options.subCommunities}
      />

      {rows.length === 0 ? (
        <EmptyState
          icon={<SlidersHorizontal className="size-5" />}
          title="No profiles match those filters"
          description="Try widening the age range, or clearing the community and city filters."
          action={
            <Link href="/matrimony" className={buttonClasses("secondary")}>
              Clear filters
            </Link>
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
            {rows.map((profile) => (
              <ProfileCard key={profile.id} profile={profile} />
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

      {!me?.profile ? (
        <div className="rounded-2xl border border-brand/20 bg-brand-soft p-5">
          <p className="flex items-center gap-2 font-medium text-brand">
            <Heart className="size-4" aria-hidden />
            You have not created your own profile yet
          </p>
          <p className="mt-1 text-sm text-text-muted">
            Members are far more likely to respond to an interest when they can
            see who it came from.
          </p>
          <ButtonLink href="/matrimony/me" size="sm" className="mt-4">
            Create my profile
          </ButtonLink>
        </div>
      ) : null}
    </Container>
  );
}
