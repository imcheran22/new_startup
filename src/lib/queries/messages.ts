import "server-only";

import { prisma } from "@/lib/prisma";

/**
 * Unread messages across every conversation the member takes part in.
 *
 * "Unread" is per participant: anything posted by someone else after that
 * participant's `lastReadAt`. Two queries rather than one because each
 * conversation has its own read cursor — still constant work per request,
 * since a member has a bounded number of threads.
 */
export async function countUnreadMessages(userId: string): Promise<number> {
  const participants = await prisma.conversationParticipant.findMany({
    where: { userId },
    select: { conversationId: true, lastReadAt: true },
  });

  if (participants.length === 0) return 0;

  return prisma.message.count({
    where: {
      senderId: { not: userId },
      deletedAt: null,
      OR: participants.map((p) => ({
        conversationId: p.conversationId,
        createdAt: { gt: p.lastReadAt ?? new Date(0) },
      })),
    },
  });
}
