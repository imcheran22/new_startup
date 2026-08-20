"use client";

import { Check, Heart, MessageCircle, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useFormStatus } from "react-dom";

import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Textarea } from "@/components/ui/form";
import {
  respondToInterestAction,
  sendInterestAction,
  withdrawInterestAction,
} from "@/lib/actions/matrimony";

interface InterestState {
  id: string;
  status: string;
  fromUserId: string;
  conversation: { id: string } | null;
}

function SubmitButton({
  children,
  variant = "primary",
  className,
}: {
  children: React.ReactNode;
  variant?: "primary" | "secondary" | "critical";
  className?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className={buttonClasses(variant, "md", className)}
    >
      {pending ? "Working…" : children}
    </button>
  );
}

/**
 * The whole interest lifecycle in one component, because which control you
 * should see depends entirely on which state the pair is in — splitting it up
 * makes it far too easy to render two contradictory buttons at once.
 */
export function InterestActions({
  profileUserId,
  profileName,
  isOwner,
  interest,
  viewerId,
}: {
  profileUserId: string;
  profileName: string;
  isOwner: boolean;
  interest: InterestState | null;
  viewerId: string;
}) {
  const [composing, setComposing] = useState(false);

  if (isOwner) {
    return (
      <div className="rounded-2xl border border-line bg-bg-subtle p-4">
        <p className="text-sm text-text-muted">
          This is your own profile.{" "}
          <Link
            href="/matrimony/me"
            className="font-medium text-brand underline underline-offset-4"
          >
            Edit it
          </Link>
        </p>
      </div>
    );
  }

  // --- matched: chat is open ---
  if (interest?.status === "ACCEPTED") {
    return (
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-positive/25 bg-positive-soft p-4">
        <Badge tone="positive">
          <Check className="size-3" aria-hidden />
          Matched
        </Badge>
        <p className="text-sm text-text-muted">
          Photos and horoscope are unlocked for you both.
        </p>
        {interest.conversation ? (
          <Link
            href={`/messages/${interest.conversation.id}`}
            className={buttonClasses("primary", "sm", "ml-auto")}
          >
            <MessageCircle className="size-4" aria-hidden />
            Message
          </Link>
        ) : null}
      </div>
    );
  }

  // --- they wrote to us and we have not answered ---
  if (interest?.status === "PENDING" && interest.fromUserId === profileUserId) {
    return (
      <div className="flex flex-col gap-3 rounded-2xl border border-brand/20 bg-brand-soft p-4">
        <p className="text-sm">
          <span className="font-medium">{profileName}</span> has expressed
          interest in you.
        </p>
        <div className="flex gap-2">
          <form action={respondToInterestAction}>
            <input type="hidden" name="interestId" value={interest.id} />
            <input type="hidden" name="decision" value="accept" />
            <SubmitButton>
              <Check className="size-4" aria-hidden />
              Accept
            </SubmitButton>
          </form>
          <form action={respondToInterestAction}>
            <input type="hidden" name="interestId" value={interest.id} />
            <input type="hidden" name="decision" value="decline" />
            <SubmitButton variant="secondary">
              <X className="size-4" aria-hidden />
              Decline
            </SubmitButton>
          </form>
        </div>
      </div>
    );
  }

  // --- we wrote to them and are waiting ---
  if (interest?.status === "PENDING" && interest.fromUserId === viewerId) {
    return (
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-bg-subtle p-4">
        <Badge>Interest sent</Badge>
        <p className="text-sm text-text-muted">
          Waiting for {profileName.split(" ")[0]} to respond.
        </p>
        <form action={withdrawInterestAction} className="ml-auto">
          <input type="hidden" name="interestId" value={interest.id} />
          <SubmitButton variant="secondary">Withdraw</SubmitButton>
        </form>
      </div>
    );
  }

  if (interest?.status === "DECLINED") {
    return (
      <div className="rounded-2xl border border-line bg-bg-subtle p-4">
        <p className="text-sm text-text-muted">
          This interest was declined. Please respect that and do not send
          another.
        </p>
      </div>
    );
  }

  // --- nothing yet ---
  return (
    <div className="rounded-2xl border border-line bg-surface p-4">
      {composing ? (
        <form action={sendInterestAction} className="flex flex-col gap-3">
          <input type="hidden" name="toUserId" value={profileUserId} />
          <Textarea
            name="message"
            maxLength={500}
            rows={3}
            placeholder={`A short note to ${profileName.split(" ")[0]} — who you are, and why you are writing. Optional, but it helps.`}
          />
          <div className="flex gap-2">
            <SubmitButton>
              <Heart className="size-4" aria-hidden />
              Send interest
            </SubmitButton>
            <button
              type="button"
              onClick={() => setComposing(false)}
              className={buttonClasses("ghost", "md")}
            >
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setComposing(true)}
            className={buttonClasses("primary", "md")}
          >
            <Heart className="size-4" aria-hidden />
            Express interest
          </button>
          <p className="text-sm text-text-muted">
            They will see your profile and can accept or decline.
          </p>
        </div>
      )}
    </div>
  );
}
