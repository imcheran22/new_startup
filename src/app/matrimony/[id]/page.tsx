import {
  Briefcase,
  GraduationCap,
  Home,
  Lock,
  MapPin,
  Ruler,
  Sparkles,
  Users,
} from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import { ReportButton } from "@/components/report-button";
import { Badge, VerifiedBadge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card, Container } from "@/components/ui/layout";
import { requireActiveMember } from "@/lib/authz";
import {
  ageFrom,
  DIET_LABELS,
  EDUCATION_LABELS,
  formatHeight,
  formatRelativeTime,
  INCOME_LABELS,
  MANAGED_BY_LABELS,
  MARITAL_LABELS,
  photoUrl,
} from "@/lib/display";
import { getProfileForViewer } from "@/lib/queries/matrimony";

import { InterestActions } from "./interest-actions";

export const metadata: Metadata = { title: "Profile" };

function Fact({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string | null;
}) {
  if (!value) return null;
  return (
    <div className="flex gap-3">
      <span className="mt-0.5 text-text-faint">{icon}</span>
      <span className="min-w-0">
        <span className="block text-xs text-text-muted">{label}</span>
        <span className="block text-sm">{value}</span>
      </span>
    </div>
  );
}

export default async function ProfileDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const viewer = await requireActiveMember();
  const { id } = await params;

  const profile = await getProfileForViewer(id, viewer.id);
  if (!profile) notFound();

  const age = ageFrom(profile.user.dob);
  const primary = profile.photos.find((p) => p.isPrimary) ?? profile.photos[0];
  const gallery = profile.photos.filter((p) => p.id !== primary?.id);

  return (
    <Container className="flex flex-col gap-6">
      <div className="grid gap-6 md:grid-cols-[minmax(0,320px)_1fr]">
        {/* ---- photos ---- */}
        <div className="flex flex-col gap-3">
          <div className="relative aspect-[4/5] overflow-hidden rounded-2xl border border-line bg-bg-subtle">
            {primary ? (
              // eslint-disable-next-line @next/next/no-img-element -- authorising route
              <img
                src={photoUrl(primary.id)}
                alt={`Photograph of ${profile.user.name}`}
                className="size-full object-cover"
              />
            ) : (
              <div className="grid size-full place-items-center text-sm text-text-faint">
                No photo yet
              </div>
            )}

            {!profile.matched && primary && primary.privacy !== "PUBLIC" ? (
              <div className="absolute inset-x-0 bottom-0 flex items-center gap-2 bg-black/55 px-3 py-2.5 text-xs text-white backdrop-blur-sm">
                <Lock className="size-3.5 shrink-0" aria-hidden />
                Photos become clear once you both accept
              </div>
            ) : null}
          </div>

          {gallery.length > 0 ? (
            <div className="grid grid-cols-3 gap-2">
              {gallery.map((photo) => (
                <div
                  key={photo.id}
                  className="aspect-square overflow-hidden rounded-xl border border-line bg-bg-subtle"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- authorising route */}
                  <img
                    src={photoUrl(photo.id)}
                    alt=""
                    className="size-full object-cover"
                    loading="lazy"
                  />
                </div>
              ))}
            </div>
          ) : null}
        </div>

        {/* ---- identity + actions ---- */}
        <div className="flex flex-col gap-5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-3xl sm:text-4xl">
                {profile.user.name}
              </h1>
              {profile.user.communityVerified ? <VerifiedBadge /> : null}
            </div>

            <p className="mt-2 text-sm text-text-muted">
              {[
                age ? `${age} years` : null,
                formatHeight(profile.heightCm),
                profile.user.subCommunity,
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>

            <div className="mt-3 flex flex-wrap gap-2">
              {profile.managedByType !== "SELF" ? (
                <Badge tone="brand">
                  {MANAGED_BY_LABELS[profile.managedByType]}
                </Badge>
              ) : null}
              <Badge>
                Active {formatRelativeTime(profile.user.lastActiveAt)}
              </Badge>
            </div>
          </div>

          <InterestActions
            profileUserId={profile.user.id}
            profileName={profile.user.name}
            isOwner={profile.isOwner}
            interest={profile.interest}
            viewerId={viewer.id}
          />

          <Card>
            <div className="grid gap-4 sm:grid-cols-2">
              <Fact
                icon={<Briefcase className="size-4" />}
                label="Profession"
                value={profile.profession}
              />
              <Fact
                icon={<GraduationCap className="size-4" />}
                label="Education"
                value={
                  profile.education ??
                  (profile.educationLevel
                    ? EDUCATION_LABELS[profile.educationLevel]
                    : null)
                }
              />
              <Fact
                icon={<MapPin className="size-4" />}
                label="City"
                value={profile.user.chapter?.name ?? null}
              />
              <Fact
                icon={<Home className="size-4" />}
                label="Native place"
                value={profile.user.nativePlace}
              />
              <Fact
                icon={<Ruler className="size-4" />}
                label="Height"
                value={formatHeight(profile.heightCm)}
              />
              <Fact
                icon={<Users className="size-4" />}
                label="Marital status"
                value={
                  profile.maritalStatus
                    ? MARITAL_LABELS[profile.maritalStatus]
                    : null
                }
              />
              <Fact
                icon={<Sparkles className="size-4" />}
                label="Diet"
                value={profile.diet ? DIET_LABELS[profile.diet] : null}
              />
              <Fact
                icon={<Briefcase className="size-4" />}
                label="Income"
                value={
                  profile.incomeBand ? INCOME_LABELS[profile.incomeBand] : null
                }
              />
            </div>
          </Card>
        </div>
      </div>

      {profile.aboutMe ? (
        <Card>
          <h2 className="font-display text-xl">About</h2>
          <p className="mt-2 text-sm leading-relaxed whitespace-pre-line text-text-muted">
            {profile.aboutMe}
          </p>
        </Card>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <h2 className="font-display text-xl">Family</h2>
          <dl className="mt-3 flex flex-col gap-2 text-sm">
            {profile.fatherOccupation ? (
              <div className="flex gap-2">
                <dt className="w-32 shrink-0 text-text-muted">Father</dt>
                <dd>{profile.fatherOccupation}</dd>
              </div>
            ) : null}
            {profile.motherOccupation ? (
              <div className="flex gap-2">
                <dt className="w-32 shrink-0 text-text-muted">Mother</dt>
                <dd>{profile.motherOccupation}</dd>
              </div>
            ) : null}
            <div className="flex gap-2">
              <dt className="w-32 shrink-0 text-text-muted">Siblings</dt>
              <dd>
                {profile.brothersCount ?? 0} brother
                {profile.brothersCount === 1 ? "" : "s"},{" "}
                {profile.sistersCount ?? 0} sister
                {profile.sistersCount === 1 ? "" : "s"}
              </dd>
            </div>
          </dl>
          {profile.familyNote ? (
            <p className="mt-3 text-sm leading-relaxed text-text-muted">
              {profile.familyNote}
            </p>
          ) : null}
        </Card>

        <Card>
          <h2 className="font-display text-xl">Horoscope</h2>
          {profile.horoscope ? (
            <dl className="mt-3 flex flex-col gap-2 text-sm">
              {[
                ["Birth star", profile.horoscope.birthStar],
                ["Rashi", profile.horoscope.rashi],
                ["Lagnam", profile.horoscope.lagnam],
                ["Gothram", profile.horoscope.gothram],
                ["Birth time", profile.horoscope.birthTime],
                ["Birth place", profile.horoscope.birthPlace],
              ]
                .filter(([, value]) => Boolean(value))
                .map(([label, value]) => (
                  <div key={label} className="flex gap-2">
                    <dt className="w-32 shrink-0 text-text-muted">{label}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
            </dl>
          ) : (
            <p className="mt-2 flex items-center gap-2 text-sm text-text-muted">
              <Lock className="size-3.5" aria-hidden />
              Shared once you are both matched.
            </p>
          )}
        </Card>
      </div>

      {profile.prefAgeMin || profile.prefAgeMax || profile.prefNote ? (
        <Card>
          <h2 className="font-display text-xl">What they are looking for</h2>
          <p className="mt-2 text-sm text-text-muted">
            {profile.prefAgeMin && profile.prefAgeMax
              ? `Age ${profile.prefAgeMin}–${profile.prefAgeMax}. `
              : ""}
            {profile.prefSubCommunities.length > 0
              ? `${profile.prefSubCommunities.join(", ")}. `
              : ""}
            {profile.prefEducationLevels.length > 0
              ? `${profile.prefEducationLevels.map((level) => EDUCATION_LABELS[level]).join(", ")}. `
              : ""}
          </p>
          {profile.prefNote ? (
            <p className="mt-2 text-sm leading-relaxed text-text-muted">
              {profile.prefNote}
            </p>
          ) : null}
        </Card>
      ) : null}

      {!profile.isOwner ? (
        <div className="flex justify-center">
          <ReportButton
            targetType="PROFILE"
            targetId={profile.id}
            label="Report this profile"
          />
        </div>
      ) : null}

      <div className="flex justify-center pt-2">
        <ButtonLink href="/matrimony" variant="ghost" size="sm">
          Back to browsing
        </ButtonLink>
      </div>
    </Container>
  );
}
