import "server-only";

import sharp from "sharp";

/**
 * Uploaded image processing and storage.
 *
 * Bytes live in Postgres, not on disk. The previous implementation wrote to
 * `.uploads/` under `process.cwd()`, which works locally and cannot work on
 * Vercel: the deployment filesystem is read-only outside `/tmp`, so every
 * upload failed with EROFS, and `/tmp` is per-instance and ephemeral, so
 * anything written there would be unreadable from the next request anyway.
 * A `bytea` column is the one option that needs no second account and no
 * second bill, which is the same reason the rest of this app is on free tiers.
 *
 * Everything is re-encoded to WebP on the way in. That does three things at
 * once: it keeps rows small enough for a database to be a sane place to put
 * them (a 5MB phone photo lands at 100-300KB), it makes the `image/webp`
 * Content-Type the routes send actually true, and it strips EXIF — which for
 * a matrimony profile means stripping the GPS coordinates of someone's home.
 *
 * Moving to object storage later means reimplementing `putImage` to return a
 * key instead of bytes; nothing outside this file and the two image routes
 * knows where bytes live.
 *
 * Security decisions flagged for review:
 *
 *  1. The uploaded filename is never used, so a file called "../../server.js"
 *     is not representable.
 *  2. The content type is verified from the file's own magic bytes, not the
 *     browser-supplied Content-Type header, which is trivially forged.
 *  3. Only JPEG, PNG and WebP are accepted. Notably not SVG — an SVG is a
 *     document that can carry script, and these are served back to members.
 *  4. Size is capped before anything is decoded, and sharp's own pixel limit
 *     stops a small file that decompresses into a huge bitmap.
 *  5. The blurred derivative is downscaled to 64px *before* being blurred, so
 *     the detail is gone from the stored bytes rather than merely hidden.
 *     There is nothing to sharpen back up.
 */

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const MAX_IMAGES_PER_LISTING = 4;

/** Long edge of a stored image. Plenty for a phone screen, small in a row. */
const MAX_EDGE = 1600;

/** Long edge of the blurred derivative, before blurring. */
const BLUR_EDGE = 64;

export const STORED_MIME = "image/webp";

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

/**
 * Copy into a freshly allocated ArrayBuffer.
 *
 * Prisma's `Bytes` and the fetch `BodyInit` both want `Uint8Array<ArrayBuffer>`
 * specifically — a view that cannot be backed by a SharedArrayBuffer. A Buffer
 * from sharp is `Uint8Array<ArrayBufferLike>`, which TypeScript will not widen
 * for them, so the copy is what makes the type honest rather than cast away.
 */
export function toBytes(source: Uint8Array): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(source.byteLength);
  out.set(source);
  return out;
}

export interface StoredImage {
  /** WebP bytes, ready for a Bytes column. */
  data: Uint8Array<ArrayBuffer>;
  mime: string;
  bytes: number;
  width: number;
  height: number;
}

export type PutImageResult =
  | { ok: true; image: StoredImage }
  | { ok: false; reason: "too_large" | "unsupported_type" | "empty" };

/**
 * Validate, normalise and re-encode an uploaded image.
 *
 * `folder` is gone: there is no longer a path to put anything in. Callers pick
 * the table instead, which is where the distinction actually mattered.
 */
export async function putImage(file: File): Promise<PutImageResult> {
  if (file.size === 0) return { ok: false, reason: "empty" };
  if (file.size > MAX_IMAGE_BYTES) return { ok: false, reason: "too_large" };

  const raw = new Uint8Array(await file.arrayBuffer());
  if (!sniffImage(raw)) return { ok: false, reason: "unsupported_type" };

  try {
    // `rotate()` with no argument applies the EXIF orientation and then drops
    // the tag, so a portrait photo does not arrive on its side.
    const { data, info } = await sharp(raw)
      .rotate()
      .resize({ width: MAX_EDGE, height: MAX_EDGE, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer({ resolveWithObject: true });

    return {
      ok: true,
      image: {
        data: toBytes(data),
        mime: STORED_MIME,
        bytes: data.byteLength,
        width: info.width,
        height: info.height,
      },
    };
  } catch {
    // Magic bytes said it was an image but the decoder disagreed — truncated
    // upload, or a header glued onto something else.
    return { ok: false, reason: "unsupported_type" };
  }
}

/**
 * A blurred, thumbnail-sized derivative, safe to show to a viewer who is not
 * cleared for the original.
 *
 * The order matters: downscale to 64px first, then blur. The detail is
 * destroyed by the resample, not merely obscured by the blur, so no amount of
 * sharpening recovers a face from these bytes.
 */
export async function blurredDerivative(
  data: Uint8Array,
): Promise<Uint8Array<ArrayBuffer>> {
  const out = await sharp(data)
    .resize({ width: BLUR_EDGE, height: BLUR_EDGE, fit: "inside" })
    .blur(6)
    .webp({ quality: 55 })
    .toBuffer();

  return toBytes(out);
}
