import { MessageCircle } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { Avatar } from "@/components/ui/avatar";
import { Badge, VerifiedBadge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Container, EmptyState, PageHeader } from "@/components/ui/layout";
import { requireActiveMember } from "@/lib/authz";
import { formatRelativeTime, listingImageUrl, photoUrl } from "@/lib/display";
import { listConversations } from "@/lib/queries/conversations";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Messages" };

export default async function MessagesPage() {
  const viewer = await requireActiveMember("/messages");
  const conversations = await listConversations(viewer.id);

  return (
    <Container className="flex flex-col gap-6">
      <PageHeader
        title="Messages"
        description="Matrimony matches and marketplace enquiries, in one place."
      />

      {conversations.length === 0 ? (
        <EmptyState
          icon={<MessageCircle className="size-5" />}
          title="No conversations yet"
          description="Chats open when a matrimony interest is accepted, or when you enquire about something in the marketplace."
          action={
            <Link href="/matrimony" className={buttonClasses("primary")}>
              Browse profiles
            </Link>
          }
        />
      ) : (
        <ul className="overflow-hidden rounded-2xl border border-line bg-surface">
          {conversations.map((conversation, index) => {
            const photo =
              conversation.other?.profile?.photos[0]?.id ?? null;
            const listingImage = conversation.listing?.images[0]?.id ?? null;

            return (
              <li key={conversation.id}>
                <Link
                  href={`/messages/${conversation.id}`}
                  className={cn(
                    "flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-bg-subtle",
                    index > 0 && "border-t border-line",
                  )}
                >
                  {conversation.type === "MARKETPLACE" && listingImage ? (
                    <span className="size-12 shrink-0 overflow-hidden rounded-xl border border-line bg-bg-subtle">
                      {/* eslint-disable-next-line @next/next/no-img-element -- authorising route */}
                      <img
                        src={listingImageUrl(listingImage)}
                        alt=""
                        className="size-full object-cover"
                        loading="lazy"
                      />
                    </span>
                  ) : (
                    <Avatar
                      name={conversation.other?.name ?? "Member"}
                      seed={conversation.other?.id ?? conversation.id}
                      src={photo ? photoUrl(photo) : conversation.other?.image}
                      size="lg"
                    />
                  )}

                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5">
                      <span
                        className={cn(
                          "truncate",
                          conversation.unread ? "font-semibold" : "font-medium",
                        )}
                      >
                        {conversation.other?.name ?? "Former member"}
                      </span>
                      {conversation.other?.communityVerified ? (
                        <VerifiedBadge showLabel={false} />
                      ) : null}
                      {conversation.type === "MARKETPLACE" ? (
                        <Badge className="ml-1">Marketplace</Badge>
                      ) : null}
                    </span>

                    {conversation.listing ? (
                      <span className="block truncate text-xs text-text-faint">
                        {conversation.listing.title}
                      </span>
                    ) : null}

                    <span
                      className={cn(
                        "block truncate text-sm",
                        conversation.unread
                          ? "text-text"
                          : "text-text-muted",
                      )}
                    >
                      {conversation.latest
                        ? `${conversation.latest.senderId === viewer.id ? "You: " : ""}${conversation.latest.body}`
                        : "No messages yet — say hello."}
                    </span>
                  </span>

                  <span className="flex shrink-0 flex-col items-end gap-1.5">
                    <span className="text-xs text-text-faint">
                      {formatRelativeTime(conversation.lastActivity)}
                    </span>
                    {conversation.unread ? (
                      <span
                        className="size-2.5 rounded-full bg-brand"
                        aria-label="Unread"
                      />
                    ) : null}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </Container>
  );
}
