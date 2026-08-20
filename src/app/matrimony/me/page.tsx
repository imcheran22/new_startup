import { Eye, EyeOff, Pause } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { FormNotice } from "@/components/ui/form";
import { Card, Container, PageHeader } from "@/components/ui/layout";
import { setProfileVisibilityAction } from "@/lib/actions/matrimony";
import { requireActiveMember } from "@/lib/authz";
import { prisma } from "@/lib/prisma";

import { PhotoManager } from "./photo-manager";
import { ProfileForm } from "./profile-form";

export const metadata: Metadata = { title: "My matrimony profile" };

type SearchParams = Record<string, string | string[] | undefined>;

const VISIBILITY_COPY = {
  ACTIVE: {
    tone: "positive" as const,
    icon: Eye,
    label: "Visible to members",
    help: "Your profile appears in browsing and search.",
  },
  PAUSED: {
    tone: "neutral" as const,
    icon: Pause,
    label: "Paused",
    help: "Hidden from browsing. Existing matches can still reach you.",
  },
  HIDDEN: {
    tone: "neutral" as const,
    icon: EyeOff,
    label: "Hidden",
    help: "Nobody can find or open your profile.",
  },
};

export default async function MyProfilePage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const viewer = await requireActiveMember("/matrimony/me");
  const params = await searchParams;

  const profile = await prisma.profile.findUnique({
    where: { userId: viewer.id },
    include: { horoscope: true, photos: { orderBy: { sortOrder: "asc" } } },
  });

  const visibility = profile?.visibility ?? "HIDDEN";
  const state = VISIBILITY_COPY[visibility];
  const StateIcon = state.icon;
  const completeness = profile?.completeness ?? 0;

  return (
    <Container className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Matrimony"
        title={profile ? "Your profile" : "Create your profile"}
        description="What other families see when they open your profile. You choose what stays private."
        actions={
          profile ? (
            <Link
              href={`/matrimony/${profile.id}`}
              className={buttonClasses("secondary", "sm")}
            >
              Preview
            </Link>
          ) : undefined
        }
      />

      {params.saved ? <FormNotice>Your profile has been saved.</FormNotice> : null}

      {profile ? (
        <Card className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium">Profile completeness</p>
              <p className="text-xs text-text-muted">
                Fuller profiles get many more responses.
              </p>
            </div>
            <span className="font-display text-2xl">{completeness}%</span>
          </div>

          <div
            className="h-2 overflow-hidden rounded-full bg-bg-subtle"
            role="progressbar"
            aria-valuenow={completeness}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Profile completeness"
          >
            <div
              className="h-full rounded-full bg-brand transition-[width] duration-500"
              style={{ width: `${completeness}%` }}
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 border-t border-line pt-4">
            <Badge tone={state.tone}>
              <StateIcon className="size-3" aria-hidden />
              {state.label}
            </Badge>
            <p className="text-xs text-text-muted">{state.help}</p>

            <div className="ml-auto flex gap-2">
              {(["ACTIVE", "PAUSED", "HIDDEN"] as const)
                .filter((value) => value !== visibility)
                .map((value) => (
                  <form key={value} action={setProfileVisibilityAction}>
                    <input type="hidden" name="visibility" value={value} />
                    <button className={buttonClasses("secondary", "sm")}>
                      {value === "ACTIVE"
                        ? "Make visible"
                        : value === "PAUSED"
                          ? "Pause"
                          : "Hide"}
                    </button>
                  </form>
                ))}
            </div>
          </div>
        </Card>
      ) : null}

      <PhotoManager
        hasProfile={profile !== null}
        photos={(profile?.photos ?? []).map((photo) => ({
          id: photo.id,
          privacy: photo.privacy,
          isPrimary: photo.isPrimary,
        }))}
      />

      <ProfileForm profile={profile} />
    </Container>
  );
}
