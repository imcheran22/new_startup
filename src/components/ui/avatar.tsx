import { cn } from "@/lib/utils";

/**
 * Deterministic gradient avatar.
 *
 * Most members will not have uploaded a photo, and a grid of identical grey
 * silhouettes makes a community look dead. Hashing the member's id into a
 * stable warm gradient gives every profile its own colour, for free and with
 * no image request.
 */
const GRADIENTS = [
  "from-[#8c2f3f] to-[#c2695f]",
  "from-[#a8842c] to-[#d9b45c]",
  "from-[#2f6f4e] to-[#6ec294]",
  "from-[#4a3d7c] to-[#8b7bc4]",
  "from-[#8a4b2a] to-[#c48b5e]",
  "from-[#1f5f6f] to-[#5fa8b8]",
  "from-[#7a2f5f] to-[#c06fa0]",
  "from-[#5c5f2f] to-[#a3a86b]",
] as const;

function hashToIndex(seed: string, buckets: number): number {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  }
  return Math.abs(hash) % buckets;
}

export function initialsOf(name: string | null | undefined): string {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0]}${parts[parts.length - 1]![0]}`.toUpperCase();
}

const SIZES = {
  xs: "size-7 text-[10px]",
  sm: "size-9 text-xs",
  md: "size-11 text-sm",
  lg: "size-16 text-lg",
  xl: "size-24 text-2xl",
} as const;

export function Avatar({
  name,
  seed,
  src,
  size = "md",
  className,
  ring = false,
}: {
  name: string | null | undefined;
  /** Stable id so the colour never changes when the name is edited. */
  seed: string;
  src?: string | null;
  size?: keyof typeof SIZES;
  className?: string;
  ring?: boolean;
}) {
  const gradient = GRADIENTS[hashToIndex(seed, GRADIENTS.length)]!;

  return (
    <span
      className={cn(
        "relative inline-grid shrink-0 place-items-center overflow-hidden rounded-full bg-gradient-to-br font-semibold text-white select-none",
        gradient,
        SIZES[size],
        ring && "ring-2 ring-surface",
        className,
      )}
      aria-hidden={false}
      role="img"
      aria-label={name ?? "Member"}
    >
      {src ? (
        /* eslint-disable-next-line @next/next/no-img-element -- photos are served through an authorising route, not the Next image optimiser */
        <img
          src={src}
          alt=""
          className="absolute inset-0 size-full object-cover"
          loading="lazy"
        />
      ) : (
        initialsOf(name)
      )}
    </span>
  );
}
