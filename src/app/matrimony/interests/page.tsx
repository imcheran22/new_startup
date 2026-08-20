import { Check, Heart, MessageCircle, X } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { Avatar } from "@/components/ui/avatar";
import { Badge, VerifiedBadge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Card, Container, EmptyState, PageHeader } from "@/components/ui/layout";
import { requireActiveMember } from "@/lib/authz";
import {
  respondToInterestAction,
  withdrawInterestAction,
} from "@/lib/actions/matrimony";
import { formatRelativeTime, photoUrl } from "@/lib/display";
import { getInterestInbox } from "@/lib/queries/matrimony";

export const metadata: Metadata = { title: "Interests" };

const STATUS_TONE = {
  PENDING: "neutral",
  ACCEPTED: "positive",
  DECLINED: "critical",
  WITHDRAWN: "neutral",
} as const;

interface PersonSummary {
  id: string;
  name: string;
  communityVerified: boolean;
  chapter: { name: string } | null;
  profile: {
    id: string;
    profession: string | null;
    photos: { id: string; privacy: string }[];
  } | null;
}

function PersonRow({
  person,
  meta,
  children,
}: {
  person: PersonSummary;
  meta: string;
  children?: React.ReactNode;
}) {
  const photo = person.profile?.photos[0];
  const href = person.profile ? `/matrimony/${person.profile.id}` : "#";

  return (
    <Card className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <Link href={href} className="flex min-w-0 flex-1 items-center gap-3">
        <Avatar
          name={person.name}
          seed={person.id}
          src={photo ? photoUrl(photo.id) : null}
          size="lg"
        />
        <span className="min-w-0">
          <span className="flex items-center gap-1.5">
            <span className="truncate font-medium">{person.name}</span>
            {person.communityVerified ? (
              <VerifiedBadge showLabel={false} />
            ) : null}
          </span>
          <span className="block truncate text-sm text-text-muted">
            {[person.profile?.profession, person.chapter?.name]
              .filter(Boolean)
              .join(" · ")}
          </span>
          <span className="block text-xs text-text-faint">{meta}</span>
        </span>
      </Link>
      {children ? (
        <div className="flex shrink-0 flex-wrap gap-2">{children}</div>
      ) : null}
    </Card>
  );
}

export default async function InterestsPage() {
  const viewer = await requireActiveMember("/matrimony/interests");
  const { received, sent } = await getInterestInbox(viewer.id);

  const pendingReceived = received.filter((i) => i.status === "PENDING");
  const otherReceived = received.filter((i) => i.status !== "PENDING");

  return (
    <Container className="flex flex-col gap-8">
      <PageHeader
        eyebrow="Matrimony"
        title="Interests"
        description="Everyone who has written to you, and everyone you have written to."
      />

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold tracking-tight text-text-muted uppercase">
          Waiting for your answer ({pendingReceived.length})
        </h2>

        {pendingReceived.length === 0 ? (
          <EmptyState
            icon={<Heart className="size-5" />}
            title="Nothing waiting"
            description="When someone expresses interest in your profile it will appear here first."
          />
        ) : (
          pendingReceived.map((interest) => (
            <div key={interest.id} className="flex flex-col gap-2">
              <PersonRow
                person={interest.fromUser}
                meta={`Sent ${formatRelativeTime(interest.createdAt)}`}
              >
                <form action={respondToInterestAction}>
                  <input type="hidden" name="interestId" value={interest.id} />
                  <input type="hidden" name="decision" value="accept" />
                  <button className={buttonClasses("primary", "sm")}>
                    <Check className="size-4" aria-hidden />
                    Accept
                  </button>
                </form>
                <form action={respondToInterestAction}>
                  <input type="hidden" name="interestId" value={interest.id} />
                  <input type="hidden" name="decision" value="decline" />
                  <button className={buttonClasses("secondary", "sm")}>
                    <X className="size-4" aria-hidden />
                    Decline
                  </button>
                </form>
              </PersonRow>

              {interest.message ? (
                <p className="ml-4 border-l-2 border-line pl-4 text-sm text-text-muted italic">
                  “{interest.message}”
                </p>
              ) : null}
            </div>
          ))
        )}
      </section>

      {otherReceived.length > 0 ? (
        <section className="flex flex-col gap-3">
          <h2 className="text-sm font-semibold tracking-tight text-text-muted uppercase">
            Answered
          </h2>
          {otherReceived.map((interest) => (
            <PersonRow
              key={interest.id}
              person={interest.fromUser}
              meta={`Received ${formatRelativeTime(interest.createdAt)}`}
            >
              <Badge tone={STATUS_TONE[interest.status]}>
                {interest.status.toLowerCase()}
              </Badge>
              {interest.conversation ? (
                <Link
                  href={`/messages/${interest.conversation.id}`}
                  className={buttonClasses("secondary", "sm")}
                >
                  <MessageCircle className="size-4" aria-hidden />
                  Chat
                </Link>
              ) : null}
            </PersonRow>
          ))}
        </section>
      ) : null}

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold tracking-tight text-text-muted uppercase">
          Interests you sent ({sent.length})
        </h2>

        {sent.length === 0 ? (
          <EmptyState
            icon={<Heart className="size-5" />}
            title="You have not written to anyone yet"
            description="Browse profiles and express interest in the ones that look right."
            action={
              <Link href="/matrimony" className={buttonClasses("primary")}>
                Browse profiles
              </Link>
            }
          />
        ) : (
          sent.map((interest) => (
            <PersonRow
              key={interest.id}
              person={interest.toUser}
              meta={`Sent ${formatRelativeTime(interest.createdAt)}`}
            >
              <Badge tone={STATUS_TONE[interest.status]}>
                {interest.status.toLowerCase()}
              </Badge>
              {interest.status === "PENDING" ? (
                <form action={withdrawInterestAction}>
                  <input type="hidden" name="interestId" value={interest.id} />
                  <button className={buttonClasses("ghost", "sm")}>
                    Withdraw
                  </button>
                </form>
              ) : null}
              {interest.conversation ? (
                <Link
                  href={`/messages/${interest.conversation.id}`}
                  className={buttonClasses("secondary", "sm")}
                >
                  <MessageCircle className="size-4" aria-hidden />
                  Chat
                </Link>
              ) : null}
            </PersonRow>
          ))
        )}
      </section>
    </Container>
  );
}
