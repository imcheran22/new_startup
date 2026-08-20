import { readFile } from "node:fs/promises";
import path from "node:path";

import { getSessionUser } from "@/lib/authz";
import { isSeedKey, renderPlaceholderSvg } from "@/lib/photos/render";
import { prisma } from "@/lib/prisma";

/**
 * Listing photographs. Simpler than matrimony photos — there is no privacy
 * tier, but they are still members-only: the marketplace is not public, and
 * serving these from a public folder would leak what the community is selling
 * to anyone who guessed a filename.
 */

const UPLOAD_ROOT = path.join(process.cwd(), ".uploads");

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ imageId: string }> },
) {
  const { imageId } = await params;

  const viewer = await getSessionUser();
  if (!viewer || viewer.status !== "ACTIVE") {
    return new Response("Not found", { status: 404 });
  }

  const image = await prisma.listingImage.findUnique({
    where: { id: imageId },
    select: {
      storageKey: true,
      listing: { select: { status: true } },
    },
  });

  if (!image || image.listing.status === "REMOVED") {
    return new Response("Not found", { status: 404 });
  }

  if (isSeedKey(image.storageKey)) {
    return new Response(renderPlaceholderSvg(image.storageKey, "full"), {
      headers: {
        "Content-Type": "image/svg+xml",
        "Cache-Control": "private, max-age=3600",
        "Content-Security-Policy":
          "default-src 'none'; style-src 'unsafe-inline'",
      },
    });
  }

  const resolved = path.resolve(UPLOAD_ROOT, image.storageKey);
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
