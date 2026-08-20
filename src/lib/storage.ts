import "server-only";

import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

/**
 * Uploaded file storage.
 *
 * Local disk for now, because it costs nothing and needs no account. Files
 * land in `.uploads/`, which is outside `public/` — nothing here is reachable
 * by URL. Every read goes through an authorising route.
 *
 * Swapping to object storage later means reimplementing `putImage` and the
 * read in those routes; nothing else knows where bytes live.
 *
 * Security decisions flagged for review:
 *
 *  1. The uploaded filename is never used. A random UUID plus an extension we
 *     chose from the sniffed type becomes the key, so a file called
 *     "../../server.js" is simply not representable.
 *  2. The content type is verified from the file's own magic bytes, not the
 *     browser-supplied Content-Type header, which is trivially forged.
 *  3. Only JPEG, PNG and WebP are accepted. Notably not SVG — an SVG is a
 *     document that can carry script, and these are served back to members.
 *  4. Size is capped before anything is written.
 */

const UPLOAD_ROOT = path.join(process.cwd(), ".uploads");

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const MAX_IMAGES_PER_LISTING = 4;

type ImageKind = { ext: "jpg" | "png" | "webp"; mime: string };

/** Identify an image by its magic bytes. Returns null for anything else. */
function sniffImage(bytes: Uint8Array): ImageKind | null {
  if (bytes.length < 12) return null;

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { ext: "jpg", mime: "image/jpeg" };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  const png = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (png.every((byte, index) => bytes[index] === byte)) {
    return { ext: "png", mime: "image/png" };
  }

  // WebP: "RIFF" .... "WEBP"
  const riff = [0x52, 0x49, 0x46, 0x46];
  const webp = [0x57, 0x45, 0x42, 0x50];
  if (
    riff.every((byte, index) => bytes[index] === byte) &&
    webp.every((byte, index) => bytes[index + 8] === byte)
  ) {
    return { ext: "webp", mime: "image/webp" };
  }

  return null;
}

export interface StoredImage {
  storageKey: string;
  mime: string;
  bytes: number;
}

export type PutImageResult =
  | { ok: true; image: StoredImage }
  | { ok: false; reason: "too_large" | "unsupported_type" | "empty" };

export async function putImage(
  file: File,
  folder: "listings" | "profiles",
): Promise<PutImageResult> {
  if (file.size === 0) return { ok: false, reason: "empty" };
  if (file.size > MAX_IMAGE_BYTES) return { ok: false, reason: "too_large" };

  const bytes = new Uint8Array(await file.arrayBuffer());
  const kind = sniffImage(bytes);
  if (!kind) return { ok: false, reason: "unsupported_type" };

  const storageKey = `${folder}/${randomUUID()}.${kind.ext}`;
  const target = path.join(UPLOAD_ROOT, storageKey);

  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, bytes);

  return {
    ok: true,
    image: { storageKey, mime: kind.mime, bytes: file.size },
  };
}
