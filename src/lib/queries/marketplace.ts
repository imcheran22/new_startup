import "server-only";

import type { TradeType } from "@/generated/prisma/enums";
import { prisma } from "@/lib/prisma";

export const LISTINGS_PAGE_SIZE = 12;

export interface ListingFilters {
  categoryId?: string;
  chapterId?: string;
  tradeType?: TradeType;
  priceMin?: number;
  priceMax?: number;
  query?: string;
  page?: number;
}

export async function searchListings(filters: ListingFilters) {
  const page = Math.max(1, filters.page ?? 1);

  const where = {
    status: "ACTIVE" as const,
    seller: { status: "ACTIVE" as const },
    ...(filters.categoryId ? { categoryId: filters.categoryId } : {}),
    ...(filters.chapterId ? { chapterId: filters.chapterId } : {}),
    ...(filters.tradeType ? { tradeType: filters.tradeType } : {}),
    ...(filters.priceMin || filters.priceMax
      ? {
          priceMinor: {
            ...(filters.priceMin ? { gte: filters.priceMin * 100 } : {}),
            ...(filters.priceMax ? { lte: filters.priceMax * 100 } : {}),
          },
        }
      : {}),
    ...(filters.query
      ? {
          OR: [
            { title: { contains: filters.query, mode: "insensitive" as const } },
            {
              description: {
                contains: filters.query,
                mode: "insensitive" as const,
              },
            },
          ],
        }
      : {}),
  };

  const [rows, total] = await Promise.all([
    prisma.listing.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * LISTINGS_PAGE_SIZE,
      take: LISTINGS_PAGE_SIZE,
      select: {
        id: true,
        title: true,
        priceMinor: true,
        tradeType: true,
        negotiable: true,
        locationText: true,
        createdAt: true,
        images: { take: 1, orderBy: { sortOrder: "asc" }, select: { id: true } },
        category: { select: { name: true } },
        seller: {
          select: { id: true, name: true, communityVerified: true },
        },
      },
    }),
    prisma.listing.count({ where }),
  ]);

  return {
    rows,
    total,
    page,
    pageCount: Math.max(1, Math.ceil(total / LISTINGS_PAGE_SIZE)),
  };
}

export async function getListing(listingId: string, viewerId: string) {
  const listing = await prisma.listing.findUnique({
    where: { id: listingId },
    select: {
      id: true,
      title: true,
      description: true,
      priceMinor: true,
      tradeType: true,
      tradeWanted: true,
      negotiable: true,
      status: true,
      locationText: true,
      viewCount: true,
      createdAt: true,
      soldAt: true,
      category: { select: { id: true, name: true } },
      chapter: { select: { name: true } },
      images: { orderBy: { sortOrder: "asc" }, select: { id: true } },
      seller: {
        select: {
          id: true,
          name: true,
          image: true,
          communityVerified: true,
          createdAt: true,
          chapter: { select: { name: true } },
        },
      },
      ratings: {
        select: { id: true, raterId: true, stars: true },
      },
    },
  });

  if (!listing || listing.status === "REMOVED") return null;

  const isSeller = listing.seller.id === viewerId;

  // Is there already a thread between this viewer and this listing?
  const conversation = isSeller
    ? null
    : await prisma.conversation.findUnique({
        where: {
          listingId_initiatorId: { listingId, initiatorId: viewerId },
        },
        select: { id: true },
      });

  const sellerStats = await getSellerStats(listing.seller.id);

  return {
    ...listing,
    isSeller,
    conversation,
    sellerStats,
    viewerHasRated: listing.ratings.some((r) => r.raterId === viewerId),
  };
}

export async function getSellerStats(sellerId: string) {
  const [ratings, activeListings, soldListings] = await Promise.all([
    prisma.transactionRating.findMany({
      where: { rateeId: sellerId },
      select: { stars: true },
    }),
    prisma.listing.count({ where: { sellerId, status: "ACTIVE" } }),
    prisma.listing.count({ where: { sellerId, status: { in: ["SOLD", "TRADED"] } } }),
  ]);

  const average =
    ratings.length > 0
      ? ratings.reduce((sum, r) => sum + r.stars, 0) / ratings.length
      : null;

  return {
    ratingCount: ratings.length,
    ratingAverage: average,
    activeListings,
    soldListings,
  };
}

export async function getSellerPage(sellerId: string) {
  const [seller, listings, stats] = await Promise.all([
    prisma.user.findUnique({
      where: { id: sellerId },
      select: {
        id: true,
        name: true,
        image: true,
        communityVerified: true,
        createdAt: true,
        status: true,
        chapter: { select: { name: true } },
      },
    }),
    prisma.listing.findMany({
      where: { sellerId, status: { in: ["ACTIVE", "SOLD", "TRADED"] } },
      orderBy: { createdAt: "desc" },
      take: 30,
      select: {
        id: true,
        title: true,
        priceMinor: true,
        tradeType: true,
        status: true,
        images: { take: 1, select: { id: true } },
      },
    }),
    getSellerStats(sellerId),
  ]);

  if (!seller || seller.status !== "ACTIVE") return null;

  const reviews = await prisma.transactionRating.findMany({
    where: { rateeId: sellerId, comment: { not: null } },
    orderBy: { createdAt: "desc" },
    take: 10,
    select: {
      id: true,
      stars: true,
      comment: true,
      createdAt: true,
      rater: { select: { id: true, name: true } },
    },
  });

  return { seller, listings, stats, reviews };
}

export async function getMarketplaceFilterOptions() {
  const [categories, chapters] = await Promise.all([
    prisma.category.findMany({
      where: { kind: "MARKETPLACE", active: true },
      orderBy: { sortOrder: "asc" },
      select: { id: true, name: true, slug: true },
    }),
    prisma.chapter.findMany({
      where: { active: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
  ]);

  return { categories, chapters };
}
