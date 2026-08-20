import "server-only";

import type { EducationLevel, Gender } from "@/generated/prisma/enums";
import { hasAcceptedInterest } from "@/lib/photos/access";
import { prisma } from "@/lib/prisma";

export const PAGE_SIZE = 12;

export interface MatrimonyFilters {
  gender?: Gender;
  ageMin?: number;
  ageMax?: number;
  educationLevel?: EducationLevel;
  subCommunity?: string;
  chapterId?: string;
  query?: string;
  page?: number;
}

/** Someone aged `age` today was born no earlier than this date. */
function dobFloorForAge(age: number): Date {
  const now = new Date();
  return new Date(
    Date.UTC(now.getUTCFullYear() - age - 1, now.getUTCMonth(), now.getUTCDate() + 1),
  );
}

function dobCeilingForAge(age: number): Date {
  const now = new Date();
  return new Date(
    Date.UTC(now.getUTCFullYear() - age, now.getUTCMonth(), now.getUTCDate()),
  );
}

/**
 * Browse profiles.
 *
 * Only ACTIVE profiles belonging to ACTIVE members are ever returned, and the
 * viewer never appears in their own results. Age is filtered on the date of
 * birth column rather than a computed age so the database can use its index.
 */
export async function searchProfiles(
  viewerId: string,
  filters: MatrimonyFilters,
) {
  const page = Math.max(1, filters.page ?? 1);

  const where = {
    visibility: "ACTIVE" as const,
    userId: { not: viewerId },
    user: {
      status: "ACTIVE" as const,
      ...(filters.gender ? { gender: filters.gender } : {}),
      ...(filters.subCommunity ? { subCommunity: filters.subCommunity } : {}),
      ...(filters.chapterId ? { chapterId: filters.chapterId } : {}),
      ...(filters.ageMin || filters.ageMax
        ? {
            dob: {
              ...(filters.ageMax ? { gte: dobFloorForAge(filters.ageMax) } : {}),
              ...(filters.ageMin ? { lte: dobCeilingForAge(filters.ageMin) } : {}),
            },
          }
        : {}),
    },
    ...(filters.educationLevel
      ? { educationLevel: filters.educationLevel }
      : {}),
    ...(filters.query
      ? {
          OR: [
            { profession: { contains: filters.query, mode: "insensitive" as const } },
            { education: { contains: filters.query, mode: "insensitive" as const } },
            {
              user: {
                is: {
                  name: { contains: filters.query, mode: "insensitive" as const },
                },
              },
            },
          ],
        }
      : {}),
  };

  const [rows, total] = await Promise.all([
    prisma.profile.findMany({
      where,
      orderBy: [{ user: { lastActiveAt: "desc" } }, { createdAt: "desc" }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: {
        id: true,
        profession: true,
        education: true,
        heightCm: true,
        managedByType: true,
        user: {
          select: {
            id: true,
            name: true,
            dob: true,
            gender: true,
            communityVerified: true,
            subCommunity: true,
            nativePlace: true,
            chapter: { select: { name: true } },
          },
        },
        photos: {
          where: { isPrimary: true },
          take: 1,
          select: { id: true, privacy: true },
        },
      },
    }),
    prisma.profile.count({ where }),
  ]);

  return {
    rows,
    total,
    page,
    pageCount: Math.max(1, Math.ceil(total / PAGE_SIZE)),
  };
}

/**
 * A single profile, with everything the viewer is allowed to know about it.
 *
 * Fields behind the match gate — horoscope, income when hidden — are stripped
 * here rather than in the template, so a future page cannot accidentally
 * render something it should not have been given.
 */
export async function getProfileForViewer(profileId: string, viewerId: string) {
  const profile = await prisma.profile.findUnique({
    where: { id: profileId },
    select: {
      id: true,
      education: true,
      educationLevel: true,
      profession: true,
      employer: true,
      incomeBand: true,
      incomeVisible: true,
      heightCm: true,
      maritalStatus: true,
      diet: true,
      aboutMe: true,
      fatherOccupation: true,
      motherOccupation: true,
      brothersCount: true,
      sistersCount: true,
      familyNote: true,
      prefAgeMin: true,
      prefAgeMax: true,
      prefNote: true,
      prefSubCommunities: true,
      prefEducationLevels: true,
      visibility: true,
      managedByType: true,
      user: {
        select: {
          id: true,
          name: true,
          dob: true,
          gender: true,
          communityVerified: true,
          subCommunity: true,
          nativePlace: true,
          lastActiveAt: true,
          chapter: { select: { name: true } },
        },
      },
      photos: {
        orderBy: { sortOrder: "asc" },
        select: { id: true, privacy: true, isPrimary: true },
      },
      horoscope: {
        select: {
          birthStar: true,
          rashi: true,
          lagnam: true,
          gothram: true,
          birthTime: true,
          birthPlace: true,
          visibleToMatchesOnly: true,
        },
      },
    },
  });

  if (!profile) return null;

  const isOwner = profile.user.id === viewerId;

  // Hidden and paused profiles are visible only to their owner.
  if (!isOwner && profile.visibility !== "ACTIVE") return null;

  const matched = isOwner || (await hasAcceptedInterest(viewerId, profile.user.id));

  const interest = isOwner
    ? null
    : await prisma.interest.findFirst({
        where: {
          OR: [
            { fromUserId: viewerId, toUserId: profile.user.id },
            { fromUserId: profile.user.id, toUserId: viewerId },
          ],
        },
        select: {
          id: true,
          status: true,
          fromUserId: true,
          conversation: { select: { id: true } },
        },
      });

  const horoscope =
    profile.horoscope && (matched || !profile.horoscope.visibleToMatchesOnly)
      ? profile.horoscope
      : null;

  return {
    ...profile,
    horoscope,
    incomeBand: profile.incomeVisible || isOwner ? profile.incomeBand : null,
    isOwner,
    matched,
    interest,
  };
}

/** Interests waiting on the member, plus the ones they have sent. */
export async function getInterestInbox(userId: string) {
  const select = {
    id: true,
    status: true,
    message: true,
    createdAt: true,
    conversation: { select: { id: true } },
  } as const;

  const userSelect = {
    select: {
      id: true,
      name: true,
      communityVerified: true,
      chapter: { select: { name: true } },
      profile: {
        select: {
          id: true,
          profession: true,
          photos: {
            where: { isPrimary: true },
            take: 1,
            select: { id: true, privacy: true },
          },
        },
      },
    },
  } as const;

  const [received, sent] = await Promise.all([
    prisma.interest.findMany({
      where: { toUserId: userId },
      orderBy: { createdAt: "desc" },
      select: { ...select, fromUser: userSelect },
    }),
    prisma.interest.findMany({
      where: { fromUserId: userId },
      orderBy: { createdAt: "desc" },
      select: { ...select, toUser: userSelect },
    }),
  ]);

  return { received, sent };
}

export async function getFilterOptions() {
  const [chapters, subCommunities] = await Promise.all([
    prisma.chapter.findMany({
      where: { active: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
    prisma.user.findMany({
      where: { status: "ACTIVE", subCommunity: { not: null } },
      distinct: ["subCommunity"],
      select: { subCommunity: true },
      orderBy: { subCommunity: "asc" },
    }),
  ]);

  return {
    chapters,
    subCommunities: subCommunities
      .map((row) => row.subCommunity)
      .filter((value): value is string => Boolean(value)),
  };
}
