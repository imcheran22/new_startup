import "server-only";

import { prisma } from "@/lib/prisma";

export async function searchBusinesses(filters: {
  categoryId?: string;
  chapterId?: string;
  query?: string;
}) {
  return prisma.business.findMany({
    where: {
      status: "ACTIVE",
      owner: { status: "ACTIVE" },
      ...(filters.categoryId ? { categoryId: filters.categoryId } : {}),
      ...(filters.chapterId ? { chapterId: filters.chapterId } : {}),
      ...(filters.query
        ? {
            OR: [
              { name: { contains: filters.query, mode: "insensitive" as const } },
              {
                description: {
                  contains: filters.query,
                  mode: "insensitive" as const,
                },
              },
            ],
          }
        : {}),
    },
    orderBy: [{ verified: "desc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      description: true,
      phone: true,
      website: true,
      verified: true,
      category: { select: { name: true } },
      chapter: { select: { name: true } },
      owner: {
        select: { id: true, name: true, communityVerified: true },
      },
    },
  });
}

export async function getDirectoryFilterOptions() {
  const [categories, chapters] = await Promise.all([
    prisma.category.findMany({
      where: { kind: "BUSINESS", active: true },
      orderBy: { sortOrder: "asc" },
      select: { id: true, name: true },
    }),
    prisma.chapter.findMany({
      where: { active: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
  ]);
  return { categories, chapters };
}

export async function listUpcomingEvents(userId: string, chapterId?: string) {
  const events = await prisma.event.findMany({
    where: {
      status: "PUBLISHED",
      startsAt: { gte: new Date() },
      ...(chapterId ? { chapterId } : {}),
    },
    orderBy: { startsAt: "asc" },
    select: {
      id: true,
      title: true,
      slug: true,
      description: true,
      startsAt: true,
      locationText: true,
      capacity: true,
      chapter: { select: { id: true, name: true } },
      organizer: { select: { id: true, name: true } },
      rsvps: { select: { userId: true, status: true, guests: true } },
    },
  });

  return events.map((event) => {
    const going = event.rsvps.filter((r) => r.status === "GOING");
    const mine = event.rsvps.find((r) => r.userId === userId);

    return {
      ...event,
      goingCount: going.reduce((sum, r) => sum + 1 + r.guests, 0),
      myRsvp: mine?.status ?? null,
    };
  });
}

/**
 * Public counts for the landing page. Deliberately coarse — a visitor who has
 * not joined yet learns that the community is alive, and nothing about who is
 * in it.
 */
export async function getCommunityStats() {
  const [members, listings, matches, businesses, events] = await Promise.all([
    prisma.user.count({ where: { status: "ACTIVE" } }),
    prisma.listing.count({ where: { status: "ACTIVE" } }),
    prisma.interest.count({ where: { status: "ACCEPTED" } }),
    prisma.business.count({ where: { status: "ACTIVE" } }),
    prisma.event.count({
      where: { status: "PUBLISHED", startsAt: { gte: new Date() } },
    }),
  ]);

  const chapters = await prisma.chapter.findMany({
    where: { active: true, users: { some: { status: "ACTIVE" } } },
    orderBy: { name: "asc" },
    select: {
      name: true,
      _count: { select: { users: true } },
    },
  });

  return { members, listings, matches, businesses, events, chapters };
}
