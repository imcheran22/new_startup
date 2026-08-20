"use server";

import { randomUUID } from "node:crypto";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { requireActiveMember } from "@/lib/authz";
import { prisma } from "@/lib/prisma";
import {
  MAX_IMAGES_PER_LISTING,
  putImage,
  type StoredImage,
} from "@/lib/storage";

/**
 * `FormData.get` returns null for a field the browser did not send — an
 * unchecked checkbox, or an input that is not rendered for the current trade
 * type. Zod's `.optional()` accepts undefined but not null, so nulls have to
 * be flattened before parsing or every optional field fails validation.
 */
function field(value: FormDataEntryValue | null): string | undefined {
  if (value === null) return undefined;
  const text = String(value);
  return text.length > 0 ? text : undefined;
}

const listingSchema = z.object({
  title: z.string().trim().min(4).max(120),
  description: z.string().trim().min(10).max(4000),
  categoryId: z.string().min(1),
  tradeType: z.enum(["SELL", "TRADE", "SERVICE"]),
  // Rupees from the form; stored as paise.
  price: z
    .string()
    .optional()
    .transform((value) => {
      if (!value?.trim()) return null;
      const rupees = Number.parseFloat(value);
      if (!Number.isFinite(rupees) || rupees < 0) return null;
      return Math.round(rupees * 100);
    }),
  negotiable: z.string().optional().transform((v) => v === "on"),
  tradeWanted: z
    .string()
    .trim()
    .max(200)
    .optional()
    .transform((v) => (v ? v : null)),
  chapterId: z
    .string()
    .optional()
    .transform((v) => (v ? v : null)),
  locationText: z
    .string()
    .trim()
    .max(120)
    .optional()
    .transform((v) => (v ? v : null)),
});

export interface ListingFormState {
  error?: string;
}

const FIELD_LABELS: Record<string, string> = {
  title: "the title",
  description: "the description",
  categoryId: "the category",
  tradeType: "the listing type",
  price: "the price",
  locationText: "the area",
};

/** Zod messages are for developers; members get told which box to look at. */
function describeIssue(issue?: { path: PropertyKey[]; message: string }): string {
  const key = issue?.path?.[0];
  const label = typeof key === "string" ? FIELD_LABELS[key] : undefined;
  if (!label) return "Please check the form and try again.";
  return `Please check ${label} and try again.`;
}

export async function createListingAction(
  _prev: ListingFormState,
  formData: FormData,
): Promise<ListingFormState> {
  const viewer = await requireActiveMember();

  const parsed = listingSchema.safeParse({
    title: field(formData.get("title")),
    description: field(formData.get("description")),
    categoryId: field(formData.get("categoryId")),
    tradeType: field(formData.get("tradeType")),
    price: field(formData.get("price")),
    negotiable: field(formData.get("negotiable")),
    tradeWanted: field(formData.get("tradeWanted")),
    chapterId: field(formData.get("chapterId")),
    locationText: field(formData.get("locationText")),
  });

  if (!parsed.success) {
    return { error: describeIssue(parsed.error.issues[0]) };
  }

  const data = parsed.data;

  // Images are validated by content, not by what the browser claims. See
  // lib/storage.ts for the rules.
  const files = formData
    .getAll("images")
    .filter((entry): entry is File => entry instanceof File && entry.size > 0)
    .slice(0, MAX_IMAGES_PER_LISTING);

  const stored: StoredImage[] = [];
  for (const file of files) {
    const result = await putImage(file);
    if (!result.ok) {
      return {
        error:
          result.reason === "too_large"
            ? "One of those images is larger than 5MB."
            : "Photos must be JPEG, PNG or WebP.",
      };
    }
    stored.push(result.image);
  }

  const listing = await prisma.listing.create({
    data: {
      sellerId: viewer.id,
      title: data.title,
      description: data.description,
      categoryId: data.categoryId,
      tradeType: data.tradeType,
      priceMinor: data.tradeType === "TRADE" ? null : data.price,
      negotiable: data.negotiable,
      tradeWanted: data.tradeWanted,
      chapterId: data.chapterId,
      locationText: data.locationText,
      status: "ACTIVE",
      images: {
        create: stored.map((image, index) => ({
          // Kept for continuity with seeded rows and any future move to
          // object storage; the bytes themselves are the source of truth.
          storageKey: `listings/${randomUUID()}.webp`,
          data: image.data,
          mime: image.mime,
          bytes: image.bytes,
          width: image.width,
          height: image.height,
          sortOrder: index,
        })),
      },
    },
    select: { id: true },
  });

  revalidatePath("/marketplace");
  redirect(`/marketplace/${listing.id}`);
}

/** Opens (or re-opens) the enquiry thread between a buyer and a seller. */
export async function startEnquiryAction(formData: FormData): Promise<void> {
  const viewer = await requireActiveMember();
  const listingId = String(formData.get("listingId") ?? "");

  const listing = await prisma.listing.findUnique({
    where: { id: listingId },
    select: { id: true, sellerId: true, status: true },
  });

  if (!listing || listing.status !== "ACTIVE") {
    throw new Error("That listing is no longer available.");
  }
  if (listing.sellerId === viewer.id) {
    throw new Error("This is your own listing.");
  }

  const existing = await prisma.conversation.findUnique({
    where: {
      listingId_initiatorId: { listingId, initiatorId: viewer.id },
    },
    select: { id: true },
  });

  const conversationId =
    existing?.id ??
    (
      await prisma.conversation.create({
        data: {
          type: "MARKETPLACE",
          listingId,
          initiatorId: viewer.id,
          participants: {
            create: [{ userId: viewer.id }, { userId: listing.sellerId }],
          },
        },
        select: { id: true },
      })
    ).id;

  redirect(`/messages/${conversationId}`);
}

export async function markListingSoldAction(formData: FormData): Promise<void> {
  const viewer = await requireActiveMember();
  const listingId = String(formData.get("listingId") ?? "");

  const listing = await prisma.listing.findUnique({
    where: { id: listingId },
    select: { sellerId: true, tradeType: true, status: true },
  });

  // Only the seller closes their own listing.
  if (!listing || listing.sellerId !== viewer.id) throw new Error("Not found.");
  if (listing.status !== "ACTIVE") return;

  await prisma.listing.update({
    where: { id: listingId },
    data: {
      status: listing.tradeType === "TRADE" ? "TRADED" : "SOLD",
      soldAt: new Date(),
    },
  });

  revalidatePath(`/marketplace/${listingId}`);
  revalidatePath("/marketplace");
}

export async function reopenListingAction(formData: FormData): Promise<void> {
  const viewer = await requireActiveMember();
  const listingId = String(formData.get("listingId") ?? "");

  const listing = await prisma.listing.findUnique({
    where: { id: listingId },
    select: { sellerId: true },
  });
  if (!listing || listing.sellerId !== viewer.id) throw new Error("Not found.");

  await prisma.listing.update({
    where: { id: listingId },
    data: { status: "ACTIVE", soldAt: null },
  });

  revalidatePath(`/marketplace/${listingId}`);
}

const ratingSchema = z.object({
  listingId: z.string().min(1),
  stars: z.coerce.number().int().min(1).max(5),
  comment: z
    .string()
    .trim()
    .max(500)
    .optional()
    .transform((v) => (v ? v : null)),
});

/**
 * Ratings exist only against a finished transaction, and only between its two
 * parties — there is no open review system to brigade. The unique index on
 * (listingId, raterId) means one rating each, forever.
 */
export async function rateTransactionAction(formData: FormData): Promise<void> {
  const viewer = await requireActiveMember();

  const parsed = ratingSchema.safeParse({
    listingId: formData.get("listingId"),
    stars: formData.get("stars"),
    comment: formData.get("comment"),
  });
  if (!parsed.success) throw new Error("Please choose a rating.");

  const { listingId, stars, comment } = parsed.data;

  const listing = await prisma.listing.findUnique({
    where: { id: listingId },
    select: {
      sellerId: true,
      status: true,
      conversations: {
        where: { participants: { some: { userId: viewer.id } } },
        select: { initiatorId: true },
      },
    },
  });

  if (!listing) throw new Error("Not found.");
  if (!["SOLD", "TRADED"].includes(listing.status)) {
    throw new Error("You can rate once the deal is marked complete.");
  }

  const isSeller = listing.sellerId === viewer.id;
  const wasEnquirer = listing.conversations.length > 0;

  // You must have actually been involved.
  if (!isSeller && !wasEnquirer) {
    throw new Error("Only the two people in the deal can leave a rating.");
  }

  let rateeId: string;
  if (isSeller) {
    const buyerId = listing.conversations[0]?.initiatorId;
    if (!buyerId) throw new Error("There is nobody to rate on this listing.");
    rateeId = buyerId;
  } else {
    rateeId = listing.sellerId;
  }

  await prisma.transactionRating.upsert({
    where: { listingId_raterId: { listingId, raterId: viewer.id } },
    create: {
      listingId,
      raterId: viewer.id,
      rateeId,
      raterSide: isSeller ? "SELLER" : "BUYER",
      stars,
      comment,
    },
    update: { stars, comment },
  });

  revalidatePath(`/marketplace/${listingId}`);
  revalidatePath(`/marketplace/seller/${rateeId}`);
}
