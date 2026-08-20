"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { requireActiveMember } from "@/lib/authz";
import { prisma } from "@/lib/prisma";

const MESSAGE_MAX = 2000;

/** Simple flood guard: no more than this many messages a minute per member. */
const RATE_LIMIT_PER_MINUTE = 20;

const sendSchema = z.object({
  conversationId: z.string().min(1),
  body: z.string().trim().min(1).max(MESSAGE_MAX),
});

export async function sendMessageAction(formData: FormData): Promise<void> {
  const viewer = await requireActiveMember();

  const parsed = sendSchema.safeParse({
    conversationId: formData.get("conversationId"),
    body: formData.get("body"),
  });
  if (!parsed.success) return;

  const { conversationId, body } = parsed.data;

  // Membership in the thread is the authorisation check — re-read it here
  // rather than trusting anything the form supplied.
  const participant = await prisma.conversationParticipant.findUnique({
    where: { conversationId_userId: { conversationId, userId: viewer.id } },
    select: {
      conversation: { select: { closedAt: true } },
    },
  });

  if (!participant) throw new Error("Not found.");
  if (participant.conversation.closedAt) {
    throw new Error("This conversation is closed.");
  }

  const oneMinuteAgo = new Date(Date.now() - 60_000);
  const recentCount = await prisma.message.count({
    where: { senderId: viewer.id, createdAt: { gte: oneMinuteAgo } },
  });
  if (recentCount >= RATE_LIMIT_PER_MINUTE) {
    throw new Error("You are sending messages too quickly. Wait a moment.");
  }

  const now = new Date();

  await prisma.$transaction([
    prisma.message.create({
      data: { conversationId, senderId: viewer.id, body, createdAt: now },
    }),
    prisma.conversation.update({
      where: { id: conversationId },
      data: { lastMessageAt: now },
    }),
    // Sending is also reading.
    prisma.conversationParticipant.updateMany({
      where: { conversationId, userId: viewer.id },
      data: { lastReadAt: now },
    }),
  ]);

  revalidatePath(`/messages/${conversationId}`);
  revalidatePath("/messages");
}
