import { Lock, MapPin } from "lucide-react";
import Link from "next/link";

import { Avatar } from "@/components/ui/avatar";
import { VerifiedBadge } from "@/components/ui/badge";
import { ageFrom, photoUrl } from "@/lib/display";

export interface ProfileCardData {
  id: string;
  profession: string | null;
  heightCm: number | null;
  user: {
    id: string;
    name: string;
    dob: Date | null;
    communityVerified: boolean;
    subCommunity: string | null;
    chapter: { name: string } | null;
  };
  photos: { id: string; privacy: string }[];
}

/**
 * Grid tile for the browse screen. Photo-led, because that is what people
 * actually scan for — but the photo is served through the authorising route,
 * so a locked one is genuinely blurred bytes rather than a CSS trick.
 */
export function ProfileCard({ profile }: { profile: ProfileCardData }) {
  const age = ageFrom(profile.user.dob);
  const photo = profile.photos[0];
  const locked = photo && photo.privacy !== "PUBLIC";

  return (
    <Link
      href={`/matrimony/${profile.id}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-card transition-all duration-150 hover:border-line-strong hover:shadow-float"
    >
      <div className="relative aspect-[4/5] overflow-hidden bg-bg-subtle">
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element -- authorising route, not the image optimiser
          <img
            src={photoUrl(photo.id)}
            alt=""
            className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            loading="lazy"
          />
        ) : (
          <div className="grid size-full place-items-center">
            <Avatar name={profile.user.name} seed={profile.user.id} size="xl" />
          </div>
        )}

        {locked ? (
          <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-full bg-black/55 px-2 py-1 text-[10px] font-medium text-white backdrop-blur-sm">
            <Lock className="size-3" aria-hidden />
            Unlocks on match
          </span>
        ) : null}

        {profile.user.communityVerified ? (
          <span className="absolute top-2.5 right-2.5 grid size-6 place-items-center rounded-full bg-black/55 backdrop-blur-sm">
            <VerifiedBadge showLabel={false} className="text-white" />
          </span>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col gap-1 p-3.5">
        <p className="truncate font-medium tracking-tight">
          {profile.user.name}
        </p>
        <p className="text-xs text-text-muted">
          {[age ? `${age} yrs` : null, profile.user.subCommunity]
            .filter(Boolean)
            .join(" · ")}
        </p>
        {profile.profession ? (
          <p className="truncate text-xs text-text-muted">
            {profile.profession}
          </p>
        ) : null}
        {profile.user.chapter ? (
          <p className="mt-auto flex items-center gap-1 pt-1.5 text-xs text-text-faint">
            <MapPin className="size-3 shrink-0" aria-hidden />
            {profile.user.chapter.name}
          </p>
        ) : null}
      </div>
    </Link>
  );
}
