import { getSessionUser } from "@/lib/authz";
import { isSeedKey, renderPlaceholderSvg } from "@/lib/photos/render";
import { prisma } from "@/lib/prisma";
import { toBytes } from "@/lib/storage";

/**
 * Listing photographs. Simpler than matrimony photos — there is no privacy
 * tier, but they are still members-only: the marketplace is not public, and
 * serving these from a public folder would leak what the community is selling
 * to anyone who guessed a filename.
 *
 * Bytes come from the database. They used to come from `.uploads/` on the
 * local filesystem, which does not survive a deployment to Vercel — see
 * lib/storage.ts.
 */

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
      data: true,
      mime: true,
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
        "X-Content-Type-Options": "nosniff",
      },
    });
  }

  if (!image.data) return new Response("Not found", { status: 404 });

  return new Response(toBytes(image.data), {
    headers: {
      "Content-Type": image.mime ?? "image/webp",
      "Cache-Control": "private, max-age=3600",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
