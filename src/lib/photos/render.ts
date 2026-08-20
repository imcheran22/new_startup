import "server-only";

/**
 * Placeholder imagery for seeded development data.
 *
 * Seeded photos have a storage key of `seed:...` and no file behind them.
 * Rather than ship stock photographs of people who never consented to being
 * in a demo, we generate an abstract portrait: a deterministic gradient with
 * a soft figure. It reads as "a person's photo" at thumbnail size, tells the
 * truth up close, and costs nothing to store.
 *
 * Real uploads never come through here.
 */

const PALETTES: readonly (readonly [string, string])[] = [
  ["#8c2f3f", "#d99c8f"],
  ["#a8842c", "#e8d09a"],
  ["#2f6f4e", "#9ed4b6"],
  ["#4a3d7c", "#b0a3dd"],
  ["#8a4b2a", "#dfae87"],
  ["#1f5f6f", "#8fc9d6"],
  ["#7a2f5f", "#d99ec4"],
  ["#5c5f2f", "#c3c78e"],
];

function hash(seed: string): number {
  let value = 0;
  for (let i = 0; i < seed.length; i += 1) {
    value = (value * 31 + seed.charCodeAt(i)) | 0;
  }
  return Math.abs(value);
}

export function isSeedKey(storageKey: string): boolean {
  return storageKey.startsWith("seed:");
}

export function renderPlaceholderSvg(
  storageKey: string,
  variant: "full" | "blurred",
): string {
  const h = hash(storageKey);
  const [from, to] = PALETTES[h % PALETTES.length]!;
  const isListing = storageKey.startsWith("seed:listing");

  const blur = variant === "blurred" ? 34 : 0;
  const width = isListing ? 1200 : 800;
  const height = isListing ? 900 : 1000;

  const figure = isListing
    ? `<rect x="${width * 0.24}" y="${height * 0.3}" width="${width * 0.52}" height="${height * 0.4}" rx="${width * 0.04}" fill="#ffffff" opacity="0.16"/>
       <circle cx="${width * 0.36}" cy="${height * 0.42}" r="${width * 0.045}" fill="#ffffff" opacity="0.22"/>`
    : `<circle cx="${width / 2}" cy="${height * 0.36}" r="${width * 0.17}" fill="#ffffff" opacity="0.2"/>
       <path d="M ${width * 0.18} ${height} C ${width * 0.18} ${height * 0.66}, ${width * 0.82} ${height * 0.66}, ${width * 0.82} ${height} Z" fill="#ffffff" opacity="0.2"/>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${from}"/>
      <stop offset="100%" stop-color="${to}"/>
    </linearGradient>
    <filter id="b" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="${blur}"/>
    </filter>
  </defs>
  <rect width="${width}" height="${height}" fill="url(#g)"/>
  <g filter="url(#b)">${figure}</g>
</svg>`;
}
