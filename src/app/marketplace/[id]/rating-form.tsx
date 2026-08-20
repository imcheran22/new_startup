"use client";

import { Star } from "lucide-react";
import { useState } from "react";
import { useFormStatus } from "react-dom";

import { buttonClasses } from "@/components/ui/button";
import { Textarea } from "@/components/ui/form";
import { rateTransactionAction } from "@/lib/actions/marketplace";
import { cn } from "@/lib/utils";

function SubmitButton({ disabled }: { disabled: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending || disabled}
      className={buttonClasses("primary", "md")}
    >
      {pending ? "Saving…" : "Submit rating"}
    </button>
  );
}

export function RatingForm({ listingId }: { listingId: string }) {
  const [stars, setStars] = useState(0);
  const [hovered, setHovered] = useState(0);

  const shown = hovered || stars;

  return (
    <form action={rateTransactionAction} className="flex flex-col gap-4">
      <input type="hidden" name="listingId" value={listingId} />
      <input type="hidden" name="stars" value={stars} />

      <div
        className="flex gap-1"
        role="radiogroup"
        aria-label="Rating out of five"
      >
        {[1, 2, 3, 4, 5].map((value) => (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={stars === value}
            aria-label={`${value} star${value === 1 ? "" : "s"}`}
            onClick={() => setStars(value)}
            onMouseEnter={() => setHovered(value)}
            onMouseLeave={() => setHovered(0)}
            className="rounded-full p-1 transition-transform hover:scale-110"
          >
            <Star
              className={cn(
                "size-8",
                value <= shown
                  ? "fill-gold text-gold"
                  : "text-line-strong",
              )}
              aria-hidden
            />
          </button>
        ))}
      </div>

      <Textarea
        name="comment"
        rows={3}
        maxLength={500}
        placeholder="Anything worth saying about how it went? Optional."
      />

      <div>
        <SubmitButton disabled={stars === 0} />
      </div>
    </form>
  );
}
