import { readFile } from "node:fs/promises";
import path from "node:path";

import { getSessionUser } from "@/lib/authz";
import { resolvePhotoAccess } from "@/lib/photos/access";
import { isSeedKey, renderPlaceholderSvg } from "@/lib/photos/render";
import { prisma } from "@/lib/prisma";

/**
 * The only way a matrimony photograph reaches a browser.
 *
 * Storage keys are never exposed and photos are never served from a public
 * directory, so there is no URL to guess and nothing to un-blur client-side.
 * Access is decided per request by `resolvePhotoAccess`; a viewer who is only
 * cleared for the blurred derivative is physically sent the blurred bytes.
 */

const UPLOAD_ROOT = path.join(process.cwd(), ".uploads");

function svgResponse(svg: string, cacheable: boolean): Response {
  return new Response(svg, {
    headers: {
      "Content-Type": "image/svg+xml",
      // Private: this is member data, so no shared cache may keep a copy.
      "Cache-Control": cacheable
        ? "private, max-age=3600"
        : "private, no-store",
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'",
    },
  });
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ photoId: string }> },
) {
  const { photoId } = await params;

  const viewer = await getSessionUser();
  if (!viewer || viewer.status !== "ACTIVE") {
    return new Response("Not found", { status: 404 });
  }

  const photo = await prisma.profilePhoto.findUnique({
    where: { id: photoId },
    select: {
      storageKey: true,
      blurStorageKey: true,
      privacy: true,
      profile: { select: { userId: true, visibility: true } },
    },
  });

  // 404 rather than 403 — an unauthorised viewer should not be able to learn
  // that a given photo id exists.
  if (!photo) return new Response("Not found", { status: 404 });

  const ownerId = photo.profile.userId;
  const isOwner = ownerId === viewer.id;

  // A hidden or paused profile is invisible to everyone but its owner.
  if (!isOwner && photo.profile.visibility !== "ACTIVE") {
    return new Response("Not found", { status: 404 });
  }

  const { access, viaModeration } = await resolvePhotoAccess({
    viewerId: viewer.id,
    viewerRole: viewer.role,
    ownerId,
    privacy: photo.privacy,
  });

  if (access === "denied") return new Response("Not found", { status: 404 });

  // A moderator looking at a private photo is a deliberate act. Record it.
  if (viaModeration) {
    await prisma.auditLog.create({
      data: {
        actorId: viewer.id,
        action: "moderator_viewed_private_photo",
        targetType: "PROFILE",
        targetId: photoId,
        metadata: { ownerId },
      },
    });
  }

  if (isSeedKey(photo.storageKey)) {
    return svgResponse(
      renderPlaceholderSvg(photo.storageKey, access === "full" ? "full" : "blurred"),
      true,
    );
  }

  const key =
    access === "full"
      ? photo.storageKey
      : (photo.blurStorageKey ?? photo.storageKey);

  // Defence in depth: a crafted key must not be able to walk out of the
  // upload directory.
  const resolved = path.resolve(UPLOAD_ROOT, key);
  if (!resolved.startsWith(UPLOAD_ROOT + path.sep)) {
    return new Response("Not found", { status: 404 });
  }

  try {
    const file = await readFile(resolved);
    return new Response(new Uint8Array(file), {
      headers: {
        "Content-Type": "image/webp",
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
