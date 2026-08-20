"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { requireActiveMember, requireModerator } from "@/lib/authz";
import {
  checkInviteCode,
  generateInviteCode,
  INVITE_COOKIE,
  INVITE_COOKIE_MAX_AGE,
} from "@/lib/invites";
import { prisma } from "@/lib/prisma";

/**
 * The trust layer's mutations: vouching, invites, and admin approval.
 *
 * Approving a member is the single most consequential action in this app —
 * it is what lets someone see other members' family details and photographs.
 * Every approval and rejection is written to the audit log with the actor,
 * so there is always an answer to "who let this person in".
 */

// ---------------------------------------------------------------------
// Vouching
// ---------------------------------------------------------------------

export async function respondToVouchAction(formData: FormData): Promise<void> {
  const viewer = await requireActiveMember();

  const vouchId = String(formData.get("vouchId") ?? "");
  const decision = String(formData.get("decision") ?? "");
  if (!["confirm", "decline"].includes(decision)) {
    throw new Error("Invalid request.");
  }

  const vouch = await prisma.vouchRequest.findUnique({
    where: { id: vouchId },
    select: { id: true, voucherId: true, voucheeId: true, status: true },
  });

  // Only the person being asked to vouch can answer.
  if (!vouch || vouch.voucherId !== viewer.id) throw new Error("Not found.");
  if (vouch.status !== "PENDING") return;

  const confirmed = decision === "confirm";

  await prisma.$transaction([
    prisma.vouchRequest.update({
      where: { id: vouch.id },
      data: {
        status: confirmed ? "CONFIRMED" : "DECLINED",
        respondedAt: new Date(),
      },
    }),
    prisma.auditLog.create({
      data: {
        actorId: viewer.id,
        action: confirmed ? "vouch_confirmed" : "vouch_declined",
        targetType: "USER",
        targetId: vouch.voucheeId,
      },
    }),
  ]);

  // A confirmed vouch is a recommendation, not an approval. An admin still
  // has to let them in — that is the second lock on the front door.
  revalidatePath("/dashboard");
  revalidatePath("/admin/pending-members");
}

// ---------------------------------------------------------------------
// Invites
// ---------------------------------------------------------------------

export async function createInviteCodeAction(formData: FormData): Promise<void> {
  const viewer = await requireActiveMember();

  const note = String(formData.get("note") ?? "").trim().slice(0, 120);

  // A cap, so a compromised account cannot mint hundreds of ways in.
  const liveCount = await prisma.inviteCode.count({
    where: {
      createdById: viewer.id,
      revokedAt: null,
      usedCount: { lt: 5 },
    },
  });

  if (liveCount >= 10) {
    throw new Error(
      "You already have ten unused invites. Use or revoke some first.",
    );
  }

  await prisma.inviteCode.create({
    data: {
      code: generateInviteCode(),
      createdById: viewer.id,
      maxUses: 1,
      note: note || null,
      expiresAt: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
    },
  });

  revalidatePath("/invite/manage");
}

export async function revokeInviteCodeAction(formData: FormData): Promise<void> {
  const viewer = await requireActiveMember();
  const inviteId = String(formData.get("inviteId") ?? "");

  const invite = await prisma.inviteCode.findUnique({
    where: { id: inviteId },
    select: { createdById: true },
  });

  if (!invite || invite.createdById !== viewer.id) throw new Error("Not found.");

  await prisma.inviteCode.update({
    where: { id: inviteId },
    data: { revokedAt: new Date() },
  });

  revalidatePath("/invite/manage");
}

export interface InviteCheckState {
  error?: string;
  inviterName?: string;
}

const INVITE_ERRORS: Record<string, string> = {
  unknown: "We do not recognise that code. Check it and try again.",
  used_up: "That code has already been used.",
  expired: "That code has expired. Ask the member for a new one.",
  revoked: "That code is no longer valid.",
};

/**
 * Step one of joining: prove you hold a valid invite. The code is parked in a
 * short-lived httpOnly cookie so it survives the trip to Google and back, and
 * is re-validated on the way in.
 */
export async function submitInviteCodeAction(
  _prev: InviteCheckState,
  formData: FormData,
): Promise<InviteCheckState> {
  const code = String(formData.get("code") ?? "")
    .trim()
    .toUpperCase();

  const check = await checkInviteCode(code);
  if (!check.ok) {
    return { error: INVITE_ERRORS[check.reason] ?? "That code is not valid." };
  }

  const jar = await cookies();
  jar.set(INVITE_COOKIE, code, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: INVITE_COOKIE_MAX_AGE,
  });

  redirect("/invite/accepted");
}

// ---------------------------------------------------------------------
// Admin approval
// ---------------------------------------------------------------------

export async function decideMemberAction(formData: FormData): Promise<void> {
  const moderator = await requireModerator();

  const userId = String(formData.get("userId") ?? "");
  const decision = String(formData.get("decision") ?? "");
  if (!["approve", "reject"].includes(decision)) {
    throw new Error("Invalid request.");
  }

  const target = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, status: true, role: true },
  });

  if (!target) throw new Error("Not found.");

  // A moderator must not be able to act on an admin.
  if (target.role === "ADMIN" && moderator.role !== "ADMIN") {
    throw new Error("You cannot act on that account.");
  }
  if (target.status !== "PENDING") {
    revalidatePath("/admin/pending-members");
    return;
  }

  const approved = decision === "approve";
  const now = new Date();

  await prisma.$transaction([
    prisma.user.update({
      where: { id: userId },
      data: approved
        ? {
            status: "ACTIVE",
            communityVerified: true,
            verifiedAt: now,
            verifiedById: moderator.id,
          }
        : { status: "REJECTED" },
    }),
    prisma.auditLog.create({
      data: {
        actorId: moderator.id,
        action: approved ? "member_approved" : "member_rejected",
        targetType: "USER",
        targetId: userId,
      },
    }),
  ]);

  revalidatePath("/admin/pending-members");
  revalidatePath("/admin");
}

export async function setMemberSuspensionAction(
  formData: FormData,
): Promise<void> {
  const moderator = await requireModerator();

  const userId = String(formData.get("userId") ?? "");
  const suspend = String(formData.get("suspend") ?? "") === "true";

  const target = await prisma.user.findUnique({
    where: { id: userId },
    select: { role: true, status: true },
  });

  if (!target) throw new Error("Not found.");
  if (target.role === "ADMIN" && moderator.role !== "ADMIN") {
    throw new Error("You cannot act on that account.");
  }

  await prisma.$transaction([
    prisma.user.update({
      where: { id: userId },
      data: { status: suspend ? "SUSPENDED" : "ACTIVE" },
    }),
    prisma.auditLog.create({
      data: {
        actorId: moderator.id,
        action: suspend ? "member_suspended" : "member_reinstated",
        targetType: "USER",
        targetId: userId,
      },
    }),
  ]);

  revalidatePath("/admin/members");
}

export async function decideBusinessAction(formData: FormData): Promise<void> {
  const moderator = await requireModerator();

  const businessId = String(formData.get("businessId") ?? "");
  const decision = String(formData.get("decision") ?? "");

  if (!["publish", "verify", "reject"].includes(decision)) {
    throw new Error("Invalid request.");
  }

  const now = new Date();

  await prisma.$transaction([
    prisma.business.update({
      where: { id: businessId },
      data:
        decision === "reject"
          ? { status: "REJECTED" }
          : {
              status: "ACTIVE",
              verified: decision === "verify",
              verifiedAt: decision === "verify" ? now : null,
              verifiedById: decision === "verify" ? moderator.id : null,
            },
    }),
    prisma.auditLog.create({
      data: {
        actorId: moderator.id,
        action: `business_${decision}`,
        targetType: "BUSINESS",
        targetId: businessId,
      },
    }),
  ]);

  revalidatePath("/admin/businesses");
  revalidatePath("/directory");
}
