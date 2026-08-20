import "server-only";

import { prisma } from "@/lib/prisma";

/**
 * Everything the home screen needs, in one place.
 *
 * Deliberately a handful of counts rather than a feed: the point of this
 * screen is "what needs you today", not "keep scrolling".
 */
export async function getDashboard(userId: string) {
  const [
    profile,
    pendingInterests,
    acceptedInterests,
    vouchRequests,
    myListings,
    nextEvent,
    recentListings,
  ] = await Promise.all([
    prisma.profile.findUnique({
      where: { userId },
      select: { id: true, completeness: true, visibility: true },
    }),
    prisma.interest.count({ where: { toUserId: userId, status: "PENDING" } }),
    prisma.interest.count({
      where: {
        status: "ACCEPTED",
        OR: [{ fromUserId: userId }, { toUserId: userId }],
      },
    }),
    // Vouches waiting on this member to confirm someone they invited.
    prisma.vouchRequest.findMany({
      where: { voucherId: userId, status: "PENDING" },
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        relationshipNote: true,
        createdAt: true,
        vouchee: {
          select: { id: true, name: true, image: true, status: true },
        },
      },
    }),
    prisma.listing.count({ where: { sellerId: userId, status: "ACTIVE" } }),
    prisma.event.findFirst({
      where: { status: "PUBLISHED", startsAt: { gte: new Date() } },
      orderBy: { startsAt: "asc" },
      select: {
        id: true,
        title: true,
        startsAt: true,
        locationText: true,
        chapter: { select: { name: true } },
      },
    }),
    prisma.listing.findMany({
      where: { status: "ACTIVE", sellerId: { not: userId } },
      orderBy: { createdAt: "desc" },
      take: 4,
      select: {
        id: true,
        title: true,
        priceMinor: true,
        tradeType: true,
        images: { take: 1, select: { id: true } },
      },
    }),
  ]);

  return {
    profile,
    pendingInterests,
    acceptedInterests,
    vouchRequests,
    myListings,
    nextEvent,
    recentListings,
  };
}
