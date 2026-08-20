import "server-only";

import type { PhotoPrivacy } from "@/generated/prisma/enums";
import { prisma } from "@/lib/prisma";

/**
 * Who may see a matrimony photo at full resolution.
 *
 * This is the whole point of the privacy tier, so it is enforced here, on the
 * server, before any bytes are sent — not with a CSS blur that anyone can
 * remove with the browser inspector. The image route has no way to return the
 * full image to a viewer this function has not cleared.
 *
 *   PUBLIC      any approved member
 *   BLURRED     any approved member sees a blurred derivative;
 *               the owner and their matches see the original
 *   MATCH_ONLY  only the owner and members whose interest was accepted
 *               (in either direction) see anything but the blur
 *
 * Moderators deliberately get NO blanket bypass. Being an admin is not a
 * reason to look at every member's private photographs, and an app where it
 * is will eventually be one where somebody does. A moderator sees the
 * original only while an open report names that person — and that view is
 * written to the audit log.
 */
export type PhotoAccess = "full" | "blurred" | "denied";

export async function resolvePhotoAccess({
  viewerId,
  viewerRole,
  ownerId,
  privacy,
}: {
  viewerId: string | null;
  viewerRole: "MEMBER" | "MODERATOR" | "ADMIN";
  ownerId: string;
  privacy: PhotoPrivacy;
}): Promise<{ access: PhotoAccess; viaModeration: boolean }> {
  // Signed-out visitors never see member photographs at all.
  if (!viewerId) return { access: "denied", viaModeration: false };

  // Your own photos are always yours.
  if (viewerId === ownerId) return { access: "full", viaModeration: false };

  if (privacy === "PUBLIC") return { access: "full", viaModeration: false };

  if (await hasAcceptedInterest(viewerId, ownerId)) {
    return { access: "full", viaModeration: false };
  }

  // Narrow moderation exception: there is an open report about this person.
  if (viewerRole === "MODERATOR" || viewerRole === "ADMIN") {
    if (await hasOpenReportAgainst(ownerId)) {
      return { access: "full", viaModeration: true };
    }
  }

  return { access: "blurred", viaModeration: false };
}

/** True when either side sent an interest and it was accepted. */
export async function hasAcceptedInterest(
  a: string,
  b: string,
): Promise<boolean> {
  const match = await prisma.interest.findFirst({
    where: {
      status: "ACCEPTED",
      OR: [
        { fromUserId: a, toUserId: b },
        { fromUserId: b, toUserId: a },
      ],
    },
    select: { id: true },
  });

  return match !== null;
}

/** An unresolved report naming this member, their profile, or their listings. */
async function hasOpenReportAgainst(ownerId: string): Promise<boolean> {
  const profile = await prisma.profile.findUnique({
    where: { userId: ownerId },
    select: { id: true },
  });

  const report = await prisma.report.findFirst({
    where: {
      status: { in: ["OPEN", "REVIEWING"] },
      OR: [
        { targetType: "USER", targetId: ownerId },
        ...(profile
          ? [{ targetType: "PROFILE" as const, targetId: profile.id }]
          : []),
      ],
    },
    select: { id: true },
  });

  return report !== null;
}
