import { ArrowLeft, ShieldAlert } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Avatar } from "@/components/ui/avatar";
import { VerifiedBadge } from "@/components/ui/badge";
import { Container } from "@/components/ui/layout";
import { requireActiveMember } from "@/lib/authz";
import { formatPrice, listingImageUrl, photoUrl } from "@/lib/display";
import {
  getConversationForUser,
  markConversationRead,
} from "@/lib/queries/conversations";

import { MessageThread } from "./message-thread";

export const metadata: Metadata = { title: "Conversation" };

export default async function ConversationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const viewer = await requireActiveMember("/messages");
  const { id } = await params;

  const conversation = await getConversationForUser(id, viewer.id);

  // Not a participant reads exactly the same as does not exist.
  if (!conversation) notFound();

  await markConversationRead(conversation.id, viewer.id);

  const other = conversation.other;
  const otherPhoto = other?.profile?.photos[0]?.id ?? null;

  return (
    <Container className="flex flex-col gap-4">
      {/* ---- who you are talking to ---- */}
      <div className="flex items-center gap-3">
        <Link
          href="/messages"
          aria-label="Back to messages"
          className="grid size-10 shrink-0 place-items-center rounded-full text-text-muted transition-colors hover:bg-bg-subtle hover:text-text"
        >
          <ArrowLeft className="size-5" aria-hidden />
        </Link>

        {other ? (
          <>
            <Avatar
              name={other.name}
              seed={other.id}
              src={otherPhoto ? photoUrl(otherPhoto) : other.image}
              size="md"
            />
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1.5 truncate font-medium">
                {other.name}
                {other.communityVerified ? (
                  <VerifiedBadge showLabel={false} />
                ) : null}
              </p>
              {other.profile ? (
                <Link
                  href={`/matrimony/${other.profile.id}`}
                  className="text-xs text-text-muted underline underline-offset-4"
                >
                  View profile
                </Link>
              ) : null}
            </div>
          </>
        ) : (
          <p className="text-sm text-text-muted">This member has left.</p>
        )}
      </div>

      {/* ---- what the conversation is about ---- */}
      {conversation.listing ? (
        <Link
          href={`/marketplace/${conversation.listing.id}`}
          className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-3 transition-colors hover:border-line-strong"
        >
          {conversation.listing.images[0] ? (
            <span className="size-14 shrink-0 overflow-hidden rounded-xl bg-bg-subtle">
              {/* eslint-disable-next-line @next/next/no-img-element -- authorising route */}
              <img
                src={listingImageUrl(conversation.listing.images[0].id)}
                alt=""
                className="size-full object-cover"
              />
            </span>
          ) : null}
          <span className="min-w-0 flex-1">
            <span className="block truncate font-medium">
              {conversation.listing.title}
            </span>
            <span className="block text-sm text-text-muted">
              {formatPrice(
                conversation.listing.priceMinor,
                conversation.listing.tradeType,
              )}
              {conversation.listing.status !== "ACTIVE"
                ? ` · ${conversation.listing.status.toLowerCase()}`
                : ""}
            </span>
          </span>
        </Link>
      ) : null}

      <MessageThread
        conversationId={conversation.id}
        viewerId={viewer.id}
        messages={conversation.messages}
        otherName={other?.name ?? "Member"}
      />

      <p className="flex items-start gap-2 rounded-xl border border-line bg-bg-subtle px-3.5 py-2.5 text-xs text-text-muted">
        <ShieldAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden />
        {conversation.type === "MARKETPLACE"
          ? "This platform does not process payments. Arrange to meet somewhere public, inspect the item, and never send money in advance."
          : "Take your time. Involve your family, and do not share financial details or documents in chat."}
      </p>
    </Container>
  );
}
