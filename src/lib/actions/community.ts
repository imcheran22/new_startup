"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { requireActiveMember } from "@/lib/authz";
import { prisma } from "@/lib/prisma";

export async function rsvpAction(formData: FormData): Promise<void> {
  const viewer = await requireActiveMember();

  const eventId = String(formData.get("eventId") ?? "");
  const status = String(formData.get("status") ?? "");
  const guests = Number.parseInt(String(formData.get("guests") ?? "0"), 10);

  if (!["GOING", "MAYBE", "NOT_GOING"].includes(status)) {
    throw new Error("Invalid request.");
  }

  const event = await prisma.event.findUnique({
    where: { id: eventId },
    select: { status: true, startsAt: true },
  });

  if (!event || event.status !== "PUBLISHED") throw new Error("Not found.");
  if (event.startsAt < new Date()) {
    throw new Error("That event has already happened.");
  }

  const safeGuests = Number.isFinite(guests)
    ? Math.min(Math.max(guests, 0), 10)
    : 0;

  await prisma.eventRsvp.upsert({
    where: { eventId_userId: { eventId, userId: viewer.id } },
    create: {
      eventId,
      userId: viewer.id,
      status: status as "GOING" | "MAYBE" | "NOT_GOING",
      guests: safeGuests,
    },
    update: {
      status: status as "GOING" | "MAYBE" | "NOT_GOING",
      guests: safeGuests,
    },
  });

  revalidatePath("/events");
}

const businessSchema = z.object({
  name: z.string().trim().min(2).max(120),
  categoryId: z.string().min(1),
  description: z.string().trim().max(1000).optional(),
  phone: z.string().trim().max(20).optional(),
  email: z.string().trim().max(200).optional(),
  website: z.string().trim().max(200).optional(),
  address: z.string().trim().max(300).optional(),
  chapterId: z.string().optional(),
});

export interface BusinessFormState {
  error?: string;
  saved?: boolean;
}

/**
 * Anyone may list their business, but it goes into the queue rather than
 * straight onto the directory — the directory badge is a claim the community
 * makes, not one a member makes about themselves.
 */
export async function submitBusinessAction(
  _prev: BusinessFormState,
  formData: FormData,
): Promise<BusinessFormState> {
  const viewer = await requireActiveMember();

  const parsed = businessSchema.safeParse({
    name: formData.get("name"),
    categoryId: formData.get("categoryId"),
    description: formData.get("description") || undefined,
    phone: formData.get("phone") || undefined,
    email: formData.get("email") || undefined,
    website: formData.get("website") || undefined,
    address: formData.get("address") || undefined,
    chapterId: formData.get("chapterId") || undefined,
  });

  if (!parsed.success) {
    return { error: "Please check the form and try again." };
  }

  const data = parsed.data;

  await prisma.business.create({
    data: {
      ownerId: viewer.id,
      name: data.name,
      categoryId: data.categoryId,
      description: data.description ?? null,
      phone: data.phone ?? null,
      email: data.email ?? null,
      website: data.website ?? null,
      address: data.address ?? null,
      chapterId: data.chapterId || null,
      status: "PENDING",
    },
  });

  revalidatePath("/directory");
  return { saved: true };
}
