import "server-only";

import { randomBytes } from "node:crypto";

import { cookies } from "next/headers";

import { prisma } from "@/lib/prisma";

/**
 * Invite codes are the front door.
 *
 * A code is only a claim to be checked, never a credential: it is validated
 * against the database every single time it is used, so a tampered cookie or
 * a guessed string buys nothing. The cookie exists purely to carry the claim
 * across the OAuth redirect, which is why it is short-lived and httpOnly.
 */

export const INVITE_COOKIE = "pending_invite";
export const INVITE_COOKIE_MAX_AGE = 15 * 60;

/** Unambiguous alphabet — no O/0, no I/1 — because these get read aloud. */
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function generateInviteCode(): string {
  const bytes = randomBytes(8);
  let code = "";
  for (const byte of bytes) {
    code += ALPHABET[byte % ALPHABET.length];
  }
  return code;
}

export type InviteCheck =
  | {
      ok: true;
      invite: { id: string; createdById: string; createdByName: string };
    }
  | { ok: false; reason: "unknown" | "used_up" | "expired" | "revoked" };

export async function checkInviteCode(raw: string): Promise<InviteCheck> {
  const code = raw.trim().toUpperCase();
  if (!code) return { ok: false, reason: "unknown" };

  const invite = await prisma.inviteCode.findUnique({
    where: { code },
    select: {
      id: true,
      createdById: true,
      maxUses: true,
      usedCount: true,
      expiresAt: true,
      revokedAt: true,
      createdBy: { select: { name: true, status: true } },
    },
  });

  if (!invite) return { ok: false, reason: "unknown" };
  if (invite.revokedAt) return { ok: false, reason: "revoked" };
  if (invite.expiresAt && invite.expiresAt < new Date()) {
    return { ok: false, reason: "expired" };
  }
  if (invite.usedCount >= invite.maxUses) return { ok: false, reason: "used_up" };

  // An invite from someone who has since been suspended is not a way in.
  if (invite.createdBy.status !== "ACTIVE") {
    return { ok: false, reason: "revoked" };
  }

  return {
    ok: true,
    invite: {
      id: invite.id,
      createdById: invite.createdById,
      createdByName: invite.createdBy.name,
    },
  };
}

/**
 * Turns a validated invite into a pending member.
 *
 * Everything happens in one transaction: the redemption, the use count, and
 * the vouch request that puts the inviter on the hook. A half-applied invite
 * would leave someone inside the community with nobody accountable for them.
 */
export async function redeemInvite({
  code,
  userId,
}: {
  code: string;
  userId: string;
}): Promise<boolean> {
  const check = await checkInviteCode(code);
  if (!check.ok) return false;

  const { invite } = check;
  if (invite.createdById === userId) return false;

  try {
    await prisma.$transaction([
      prisma.inviteRedemption.create({
        data: { inviteCodeId: invite.id, userId },
      }),
      prisma.inviteCode.update({
        where: { id: invite.id },
        data: { usedCount: { increment: 1 } },
      }),
      prisma.vouchRequest.upsert({
        where: {
          voucherId_voucheeId: {
            voucherId: invite.createdById,
            voucheeId: userId,
          },
        },
        create: {
          voucherId: invite.createdById,
          voucheeId: userId,
          status: "PENDING",
        },
        update: {},
      }),
      prisma.auditLog.create({
        data: {
          actorId: userId,
          action: "invite_redeemed",
          targetType: "USER",
          targetId: userId,
          metadata: { inviteCodeId: invite.id, voucherId: invite.createdById },
        },
      }),
    ]);
    return true;
  } catch {
    // Unique constraint: this user has already redeemed an invite.
    return false;
  }
}

/**
 * Creates a pending member during OAuth sign-in, if and only if the visitor
 * arrived holding a valid invite.
 *
 * This is the one place a user row is created from an external identity, and
 * it deliberately produces a PENDING account: holding an invite gets you into
 * the waiting room, not into the community. An admin still has to approve.
 */
export async function createMemberFromInvite({
  email,
  name,
  image,
}: {
  email: string;
  name?: string | null;
  image?: string | null;
}): Promise<boolean> {
  const jar = await cookies();
  const code = jar.get(INVITE_COOKIE)?.value;
  if (!code) return false;

  const check = await checkInviteCode(code);
  if (!check.ok) return false;

  const user = await prisma.user.create({
    data: {
      email: email.toLowerCase(),
      name: name?.trim() || email.split("@")[0] || "New member",
      image: image ?? null,
      emailVerified: new Date(),
      status: "PENDING",
      communityVerified: false,
      role: "MEMBER",
    },
    select: { id: true },
  });

  const redeemed = await redeemInvite({ code, userId: user.id });

  if (!redeemed) {
    // The invite was spent between the check and the redemption. Do not leave
    // an unvouched-for account behind.
    await prisma.user.delete({ where: { id: user.id } });
    return false;
  }

  return true;
}
