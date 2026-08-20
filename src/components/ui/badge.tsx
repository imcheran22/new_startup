import { BadgeCheck, Clock } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

type Tone = "neutral" | "brand" | "gold" | "positive" | "critical";

const tones: Record<Tone, string> = {
  neutral: "border-line bg-bg-subtle text-text-muted",
  brand: "border-brand/20 bg-brand-soft text-brand",
  gold: "border-gold/25 bg-gold-soft text-gold",
  positive: "border-positive/25 bg-positive-soft text-positive",
  critical: "border-critical/25 bg-critical-soft text-critical",
};

export function Badge({
  children,
  tone = "neutral",
  className,
}: {
  children: ReactNode;
  tone?: Tone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium whitespace-nowrap",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

/**
 * The trust marker. Shown on matrimony profiles, marketplace listings and
 * directory entries for any member with `communityVerified = true`.
 *
 * Deliberately one component in one place: if the meaning of "verified" ever
 * changes there is a single thing to change and a single thing to audit.
 * Gold is reserved for this so it keeps its meaning across the app.
 */
export function VerifiedBadge({
  showLabel = true,
  className,
}: {
  showLabel?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 font-medium text-gold",
        showLabel
          ? "rounded-full border border-gold/25 bg-gold-soft px-2.5 py-1 text-[11px]"
          : "",
        className,
      )}
      title="Vouched for by a member of the community"
    >
      <BadgeCheck className="size-3.5 shrink-0" aria-hidden />
      {showLabel ? "Verified" : <span className="sr-only">Verified member</span>}
    </span>
  );
}

export function PendingBadge({ className }: { className?: string }) {
  return (
    <Badge tone="neutral" className={className}>
      <Clock className="size-3" aria-hidden />
      Awaiting approval
    </Badge>
  );
}
