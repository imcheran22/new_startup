import "server-only";

import { prisma } from "@/lib/prisma";

/**
 * One chat system for both modules.
 *
 * Access is decided by participation, not by module: if you are not a row in
 * ConversationParticipant you cannot read the thread, whether it came from a
 * matrimony match or a marketplace enquiry. That single rule is why the two
 * features can share these tables safely.
 */

export async function listConversations(userId: string) {
  const conversations = await prisma.conversation.findMany({
    where: { participants: { some: { userId } } },
    orderBy: [{ lastMessageAt: "desc" }, { createdAt: "desc" }],
    select: {
      id: true,
      type: true,
      lastMessageAt: true,
      createdAt: true,
      listing: {
        select: {
          id: true,
          title: true,
          status: true,
          images: { take: 1, select: { id: true } },
        },
      },
      participants: {
        select: {
          userId: true,
          lastReadAt: true,
          user: {
            select: {
              id: true,
              name: true,
              image: true,
              communityVerified: true,
              profile: {
                select: {
                  id: true,
                  photos: {
                    where: { isPrimary: true },
                    take: 1,
                    select: { id: true },
                  },
                },
              },
            },
          },
        },
      },
      messages: {
        orderBy: { createdAt: "desc" },
        take: 1,
        select: { body: true, senderId: true, createdAt: true, deletedAt: true },
      },
    },
  });

  return conversations.map((conversation) => {
    const me = conversation.participants.find((p) => p.userId === userId);
    const other = conversation.participants.find((p) => p.userId !== userId);
    const latest = conversation.messages[0];

    const unread = Boolean(
      latest &&
        latest.senderId !== userId &&
        (!me?.lastReadAt || latest.createdAt > me.lastReadAt),
    );

    return {
      id: conversation.id,
      type: conversation.type,
      listing: conversation.listing,
      other: other?.user ?? null,
      latest: latest ?? null,
      unread,
      lastActivity: conversation.lastMessageAt ?? conversation.createdAt,
    };
  });
}

export async function getConversationForUser(
  conversationId: string,
  userId: string,
) {
  const conversation = await prisma.conversation.findUnique({
    where: { id: conversationId },
    select: {
      id: true,
      type: true,
      closedAt: true,
      listing: {
        select: {
          id: true,
          title: true,
          status: true,
          priceMinor: true,
          tradeType: true,
          sellerId: true,
          images: { take: 1, select: { id: true } },
        },
      },
      interest: { select: { status: true } },
      participants: {
        select: {
          userId: true,
          user: {
            select: {
              id: true,
              name: true,
              image: true,
              communityVerified: true,
              status: true,
              profile: {
                select: {
                  id: true,
                  photos: {
                    where: { isPrimary: true },
                    take: 1,
                    select: { id: true },
                  },
                },
              },
            },
          },
        },
      },
      messages: {
        where: { deletedAt: null },
        orderBy: { createdAt: "asc" },
        take: 200,
        select: {
          id: true,
          body: true,
          senderId: true,
          createdAt: true,
        },
      },
    },
  });

  if (!conversation) return null;

  // The access rule. Everything else on this page assumes it has passed.
  const isParticipant = conversation.participants.some(
    (p) => p.userId === userId,
  );
  if (!isParticipant) return null;

  const other =
    conversation.participants.find((p) => p.userId !== userId)?.user ?? null;

  return { ...conversation, other };
}

export async function markConversationRead(
  conversationId: string,
  userId: string,
): Promise<void> {
  await prisma.conversationParticipant.updateMany({
    where: { conversationId, userId },
    data: { lastReadAt: new Date() },
  });
}
