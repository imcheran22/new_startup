"use server";

import { randomUUID } from "node:crypto";

import { revalidatePath } from "next/cache";

import { requireActiveMember } from "@/lib/authz";
import { scoreCompleteness } from "@/lib/completeness";
import {
  isPhotoPrivacy,
  MAX_PROFILE_PHOTOS,
  type PhotoActionState,
  type PhotoPrivacyValue,
} from "@/lib/photos/limits";
import { prisma } from "@/lib/prisma";
import { blurredDerivative, putImage } from "@/lib/storage";

/**
 * Matrimony profile photographs.
 *
 * Kept apart from actions/matrimony.ts because every export of a `"use server"`
 * module has to be an async server action, and these need to share the ownership
 * check and the completeness rescore below.
 *
 * The blurred derivative is generated here, at upload time, for every photo —
 * not lazily and not optionally. `/api/photos/[photoId]` refuses to substitute
 * the original when a derivative is missing, so a photo stored without one is a
 * photo that can never be shown to anyone outside the owner's matches.
 */

/** The caller's profile id, or null when they have not created one yet. */
async function ownProfileId(userId: string): Promise<string | null> {
  const profile = await prisma.profile.findUnique({
    where: { userId },
    select: { id: true },
  });
  return profile?.id ?? null;
}

/**
 * Re-score the completeness meter after the photo set changes.
 *
 * A photo is worth three fields, so adding the first one or removing the last
 * one visibly moves the number. Reading the profile back rather than passing
 * values in keeps this correct if the field list ever changes.
 */
async function rescore(profileId: string): Promise<void> {
  const profile = await prisma.profile.findUnique({
    where: { id: profileId },
    include: { photos: { select: { id: true }, take: 1 } },
  });
  if (!profile) return;

  await prisma.profile.update({
    where: { id: profileId },
    data: {
      completeness: scoreCompleteness(
        profile as unknown as Record<string, unknown>,
        profile.photos.length > 0,
      ),
    },
  });
}

export async function uploadProfilePhotoAction(
  _previous: PhotoActionState,
  formData: FormData,
): Promise<PhotoActionState> {
  const viewer = await requireActiveMember();

  const profileId = await ownProfileId(viewer.id);
  if (!profileId) {
    return { error: "Save your profile details first, then add photos." };
  }

  const file = formData.get("photo");
  if (!(file instanceof File) || file.size === 0) {
    return { error: "Choose a photo to upload." };
  }

  const count = await prisma.profilePhoto.count({ where: { profileId } });
  if (count >= MAX_PROFILE_PHOTOS) {
    return { error: `You can have up to ${MAX_PROFILE_PHOTOS} photos.` };
  }

  const result = await putImage(file);
  if (!result.ok) {
    return {
      error:
        result.reason === "too_large"
          ? "That image is larger than 5MB."
          : "Photos must be JPEG, PNG or WebP.",
    };
  }

  const { data, mime, bytes, width, height } = result.image;

  // If this throws, nothing is written — better than a photo that can only
  // ever be shown at full resolution.
  const blurData = await blurredDerivative(data);

  const privacyRaw = String(formData.get("privacy") ?? "");
  const privacy: PhotoPrivacyValue = isPhotoPrivacy(privacyRaw)
    ? privacyRaw
    : "BLURRED";

  await prisma.profilePhoto.create({
    data: {
      profileId,
      // Retained for continuity with seeded rows and any later move to object
      // storage; the bytes in this row are the source of truth today.
      storageKey: `profiles/${randomUUID()}.webp`,
      data,
      blurData,
      mime,
      bytes,
      width,
      height,
      privacy,
      isPrimary: count === 0,
      sortOrder: count,
    },
  });

  await rescore(profileId);

  revalidatePath("/matrimony/me");
  revalidatePath("/dashboard");
  return { ok: true, count: count + 1 };
}

export async function deleteProfilePhotoAction(
  formData: FormData,
): Promise<void> {
  const viewer = await requireActiveMember();
  const photoId = String(formData.get("photoId") ?? "");

  const profileId = await ownProfileId(viewer.id);
  if (!profileId) return;

  // Scoping the delete by profileId is the ownership check — another member's
  // photo id simply matches nothing.
  const deleted = await prisma.profilePhoto.deleteMany({
    where: { id: photoId, profileId },
  });
  if (deleted.count === 0) return;

  // Deleting the primary promotes the next one, so a profile never ends up
  // with photos but no primary.
  const remaining = await prisma.profilePhoto.findMany({
    where: { profileId },
    orderBy: { sortOrder: "asc" },
    select: { id: true, isPrimary: true },
  });

  if (remaining.length > 0 && !remaining.some((photo) => photo.isPrimary)) {
    await prisma.profilePhoto.update({
      where: { id: remaining[0]!.id },
      data: { isPrimary: true },
    });
  }

  await rescore(profileId);

  revalidatePath("/matrimony/me");
  revalidatePath("/dashboard");
}

export async function setPrimaryPhotoAction(formData: FormData): Promise<void> {
  const viewer = await requireActiveMember();
  const photoId = String(formData.get("photoId") ?? "");

  const profileId = await ownProfileId(viewer.id);
  if (!profileId) return;

  const owned = await prisma.profilePhoto.findFirst({
    where: { id: photoId, profileId },
    select: { id: true },
  });
  if (!owned) return;

  await prisma.$transaction([
    prisma.profilePhoto.updateMany({
      where: { profileId },
      data: { isPrimary: false },
    }),
    prisma.profilePhoto.update({
      where: { id: owned.id },
      data: { isPrimary: true },
    }),
  ]);

  revalidatePath("/matrimony/me");
}

export async function setPhotoPrivacyAction(formData: FormData): Promise<void> {
  const viewer = await requireActiveMember();
  const photoId = String(formData.get("photoId") ?? "");
  const privacy = String(formData.get("privacy") ?? "");

  if (!isPhotoPrivacy(privacy)) return;

  const profileId = await ownProfileId(viewer.id);
  if (!profileId) return;

  await prisma.profilePhoto.updateMany({
    where: { id: photoId, profileId },
    data: { privacy },
  });

  revalidatePath("/matrimony/me");
}
