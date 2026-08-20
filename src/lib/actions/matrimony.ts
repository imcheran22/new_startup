"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { requireActiveMember } from "@/lib/authz";
import { scoreCompleteness } from "@/lib/completeness";
import { prisma } from "@/lib/prisma";

/**
 * Matrimony mutations.
 *
 * Every action re-checks membership at the point of action rather than
 * trusting the session claims, because a member can be suspended between
 * signing in and clicking a button.
 */

async function assertActive(userId: string): Promise<void> {
  const row = await prisma.user.findUnique({
    where: { id: userId },
    select: { status: true },
  });
  if (row?.status !== "ACTIVE") {
    throw new Error("Your membership is not active.");
  }
}

/** Opens the private thread that an accepted interest unlocks. */
async function openMatrimonyConversation(
  interestId: string,
  fromUserId: string,
  toUserId: string,
): Promise<void> {
  const existing = await prisma.conversation.findUnique({
    where: { interestId },
    select: { id: true },
  });
  if (existing) return;

  await prisma.conversation.create({
    data: {
      type: "MATRIMONY",
      interestId,
      initiatorId: fromUserId,
      lastMessageAt: null,
      participants: {
        create: [{ userId: fromUserId }, { userId: toUserId }],
      },
    },
  });
}

const sendInterestSchema = z.object({
  toUserId: z.string().min(1),
  message: z.string().max(500).optional(),
});

export async function sendInterestAction(formData: FormData): Promise<void> {
  const viewer = await requireActiveMember();
  await assertActive(viewer.id);

  const parsed = sendInterestSchema.safeParse({
    toUserId: formData.get("toUserId"),
    message: formData.get("message") || undefined,
  });
  if (!parsed.success) throw new Error("Invalid request.");

  const { toUserId, message } = parsed.data;
  if (toUserId === viewer.id) throw new Error("You cannot do that.");

  const target = await prisma.user.findUnique({
    where: { id: toUserId },
    select: { status: true, profile: { select: { visibility: true } } },
  });

  if (target?.status !== "ACTIVE" || target.profile?.visibility !== "ACTIVE") {
    throw new Error("That profile is not available.");
  }

  // If they already expressed interest in us, this is a mutual yes.
  const reverse = await prisma.interest.findUnique({
    where: {
      fromUserId_toUserId: { fromUserId: toUserId, toUserId: viewer.id },
    },
    select: { id: true, status: true },
  });

  if (reverse && reverse.status === "PENDING") {
    const now = new Date();
    await prisma.interest.update({
      where: { id: reverse.id },
      data: { status: "ACCEPTED", respondedAt: now, chatUnlockedAt: now },
    });
    await openMatrimonyConversation(reverse.id, toUserId, viewer.id);
    revalidatePath("/matrimony");
    revalidatePath("/messages");
    return;
  }

  await prisma.interest.upsert({
    where: {
      fromUserId_toUserId: { fromUserId: viewer.id, toUserId },
    },
    create: {
      fromUserId: viewer.id,
      toUserId,
      message: message ?? null,
      status: "PENDING",
    },
    // Re-sending after a withdrawal puts it back in their inbox.
    update: { status: "PENDING", message: message ?? null, respondedAt: null },
  });

  revalidatePath("/matrimony");
  revalidatePath(`/matrimony/${toUserId}`);
}

export async function respondToInterestAction(formData: FormData): Promise<void> {
  const viewer = await requireActiveMember();
  await assertActive(viewer.id);

  const interestId = String(formData.get("interestId") ?? "");
  const decision = String(formData.get("decision") ?? "");
  if (!interestId || !["accept", "decline"].includes(decision)) {
    throw new Error("Invalid request.");
  }

  const interest = await prisma.interest.findUnique({
    where: { id: interestId },
    select: { id: true, fromUserId: true, toUserId: true, status: true },
  });

  // Only the recipient can answer, and only once.
  if (!interest || interest.toUserId !== viewer.id) {
    throw new Error("Not found.");
  }
  if (interest.status !== "PENDING") {
    revalidatePath("/matrimony/interests");
    return;
  }

  const now = new Date();
  const accepted = decision === "accept";

  await prisma.interest.update({
    where: { id: interest.id },
    data: {
      status: accepted ? "ACCEPTED" : "DECLINED",
      respondedAt: now,
      chatUnlockedAt: accepted ? now : null,
    },
  });

  if (accepted) {
    await openMatrimonyConversation(
      interest.id,
      interest.fromUserId,
      interest.toUserId,
    );
  }

  revalidatePath("/matrimony/interests");
  revalidatePath("/messages");
}

export async function withdrawInterestAction(formData: FormData): Promise<void> {
  const viewer = await requireActiveMember();

  const interestId = String(formData.get("interestId") ?? "");
  const interest = await prisma.interest.findUnique({
    where: { id: interestId },
    select: { id: true, fromUserId: true, status: true },
  });

  if (!interest || interest.fromUserId !== viewer.id) throw new Error("Not found.");
  if (interest.status !== "PENDING") return;

  await prisma.interest.update({
    where: { id: interest.id },
    data: { status: "WITHDRAWN", respondedAt: new Date() },
  });

  revalidatePath("/matrimony/interests");
}

// ---------------------------------------------------------------------
// Profile editing
// ---------------------------------------------------------------------

const optionalText = z
  .string()
  .trim()
  .max(2000)
  .optional()
  .transform((value) => (value ? value : null));

const optionalInt = z
  .string()
  .optional()
  .transform((value) => {
    if (!value) return null;
    const parsed = Number.parseInt(value, 10);
    return Number.isFinite(parsed) ? parsed : null;
  });

/**
 * A select that may legitimately be left blank. Anything not in the allowed
 * list becomes null rather than an error — a stale option in a cached page
 * should not fail the whole save. The cast keeps the literal union, so Prisma
 * still type-checks the enum column.
 */
const optionalEnum = <T extends string>(values: readonly T[]) =>
  z
    .string()
    .optional()
    .transform((value) =>
      value && (values as readonly string[]).includes(value)
        ? (value as T)
        : null,
    );

const profileSchema = z.object({
  education: optionalText,
  educationLevel: optionalEnum([
    "SCHOOL",
    "DIPLOMA",
    "BACHELORS",
    "MASTERS",
    "DOCTORATE",
    "PROFESSIONAL",
    "OTHER",
  ]),
  profession: optionalText,
  employer: optionalText,
  incomeBand: optionalEnum([
    "UNDER_3L",
    "L3_6",
    "L6_10",
    "L10_15",
    "L15_25",
    "L25_50",
    "ABOVE_50L",
    "PREFER_NOT_TO_SAY",
  ]),
  heightCm: optionalInt,
  maritalStatus: optionalEnum([
    "NEVER_MARRIED",
    "DIVORCED",
    "WIDOWED",
    "SEPARATED",
  ]),
  diet: optionalEnum(["VEGETARIAN", "EGGETARIAN", "NON_VEGETARIAN", "VEGAN"]),
  aboutMe: optionalText,
  fatherOccupation: optionalText,
  motherOccupation: optionalText,
  brothersCount: optionalInt,
  sistersCount: optionalInt,
  familyNote: optionalText,
  prefAgeMin: optionalInt,
  prefAgeMax: optionalInt,
  prefNote: optionalText,
  birthStar: optionalText,
  rashi: optionalText,
  gothram: optionalText,
  birthTime: optionalText,
  birthPlace: optionalText,
});

export async function saveProfileAction(formData: FormData): Promise<void> {
  const viewer = await requireActiveMember();
  await assertActive(viewer.id);

  const raw = Object.fromEntries(
    [...formData.entries()].map(([key, value]) => [key, String(value)]),
  );
  const parsed = profileSchema.safeParse(raw);
  if (!parsed.success) throw new Error("Some values were not valid.");

  const data = parsed.data;
  const {
    birthStar,
    rashi,
    gothram,
    birthTime,
    birthPlace,
    ...profileFields
  } = data;

  const existing = await prisma.profile.findUnique({
    where: { userId: viewer.id },
    select: { id: true, photos: { select: { id: true }, take: 1 } },
  });

  const completeness = scoreCompleteness(
    profileFields,
    (existing?.photos.length ?? 0) > 0,
  );

  const profile = await prisma.profile.upsert({
    where: { userId: viewer.id },
    create: {
      userId: viewer.id,
      ...profileFields,
      completeness,
    },
    update: { ...profileFields, completeness },
    select: { id: true },
  });

  const hasHoroscope = Boolean(
    birthStar ?? rashi ?? gothram ?? birthTime ?? birthPlace,
  );

  if (hasHoroscope) {
    await prisma.horoscope.upsert({
      where: { profileId: profile.id },
      create: {
        profileId: profile.id,
        birthStar,
        rashi,
        gothram,
        birthTime,
        birthPlace,
      },
      update: { birthStar, rashi, gothram, birthTime, birthPlace },
    });
  }

  revalidatePath("/matrimony/me");
  revalidatePath("/dashboard");
  redirect("/matrimony/me?saved=1");
}

export async function setProfileVisibilityAction(
  formData: FormData,
): Promise<void> {
  const viewer = await requireActiveMember();
  const visibility = String(formData.get("visibility") ?? "");

  if (!["ACTIVE", "PAUSED", "HIDDEN"].includes(visibility)) {
    throw new Error("Invalid request.");
  }

  await prisma.profile.update({
    where: { userId: viewer.id },
    data: { visibility: visibility as "ACTIVE" | "PAUSED" | "HIDDEN" },
  });

  revalidatePath("/matrimony/me");
}
