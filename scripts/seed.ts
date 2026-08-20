/**
 * Fills the database with a realistic community so every screen has
 * something in it. Safe to re-run — it clears the tables it owns first.
 *
 *   npm run db:seed
 *
 * The people, businesses and listings are invented. Nothing here is real
 * member data, and this script must never be pointed at production.
 */
import "dotenv/config";

import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "../src/generated/prisma/client";
import {
  ABOUT_LINES,
  BIRTH_STARS,
  BUSINESS_CATEGORIES,
  BUSINESSES,
  CHAPTERS,
  EVENTS,
  FAMILY_NOTES,
  FEMALE_NAMES,
  LISTINGS,
  MALE_NAMES,
  MARKETPLACE_CATEGORIES,
  NATIVE_PLACES,
  PROFESSIONS,
  RASHIS,
  SUB_COMMUNITIES,
} from "./seed-data";

const ADMIN_EMAIL = process.env.SEED_ADMIN_EMAIL ?? "imcheran22@gmail.com";
const ADMIN_NAME = process.env.SEED_ADMIN_NAME ?? "Cheran";

/** Deterministic PRNG so re-seeding produces the same community. */
function makeRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = makeRandom(20260820);

function pick<T>(items: readonly T[]): T {
  return items[Math.floor(rand() * items.length)]!;
}

function pickSome<T>(items: readonly T[], count: number): T[] {
  const pool = [...items];
  const out: T[] = [];
  for (let i = 0; i < count && pool.length > 0; i += 1) {
    out.push(pool.splice(Math.floor(rand() * pool.length), 1)[0]!);
  }
  return out;
}

function intBetween(min: number, max: number): number {
  return min + Math.floor(rand() * (max - min + 1));
}

function chance(probability: number): boolean {
  return rand() < probability;
}

function daysAgo(days: number): Date {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000);
}

function daysFromNow(days: number): Date {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
}

function dobForAge(age: number): Date {
  const now = new Date();
  return new Date(
    Date.UTC(now.getUTCFullYear() - age, intBetween(0, 11), intBetween(1, 28)),
  );
}

function phoneNumber(index: number): string {
  return `+9198${String(40000000 + index * 137).padStart(8, "0")}`;
}

function emailFor(name: string, index: number): string {
  const handle = name.toLowerCase().replace(/[^a-z]+/g, ".");
  return `${handle}.${index}@example.com`;
}

const connectionString =
  process.env.DIRECT_DATABASE_URL ?? process.env.DATABASE_URL;

if (!connectionString) {
  console.error("DATABASE_URL is not set.");
  process.exit(1);
}

if (/neon\.tech/i.test(connectionString) && !process.env.SEED_ALLOW_REMOTE) {
  console.error(
    "Refusing to seed a hosted database. Set SEED_ALLOW_REMOTE=1 if you really mean it.",
  );
  process.exit(1);
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

async function clear(): Promise<void> {
  // Order matters: children before parents.
  await prisma.auditLog.deleteMany();
  await prisma.report.deleteMany();
  await prisma.transactionRating.deleteMany();
  await prisma.message.deleteMany();
  await prisma.conversationParticipant.deleteMany();
  await prisma.conversation.deleteMany();
  await prisma.interest.deleteMany();
  await prisma.eventRsvp.deleteMany();
  await prisma.event.deleteMany();
  await prisma.business.deleteMany();
  await prisma.listingImage.deleteMany();
  await prisma.listing.deleteMany();
  await prisma.horoscope.deleteMany();
  await prisma.profilePhoto.deleteMany();
  await prisma.profile.deleteMany();
  await prisma.vouchRequest.deleteMany();
  await prisma.inviteRedemption.deleteMany();
  await prisma.inviteCode.deleteMany();
  await prisma.otpRequest.deleteMany();
  await prisma.session.deleteMany();
  await prisma.account.deleteMany();
  await prisma.user.deleteMany();
  await prisma.category.deleteMany();
  await prisma.chapter.deleteMany();
}

async function main(): Promise<void> {
  console.info("Clearing existing data…");
  await clear();

  // ---------------------------------------------------------------
  // Chapters and categories
  // ---------------------------------------------------------------
  console.info("Creating chapters and categories…");

  const chapters = await Promise.all(
    CHAPTERS.map((c) =>
      prisma.chapter.create({
        data: {
          slug: c.slug,
          name: c.name,
          city: c.city,
          state: c.state,
        },
      }),
    ),
  );
  const chapterBySlug = new Map(chapters.map((c) => [c.slug, c]));

  const marketCategories = await Promise.all(
    MARKETPLACE_CATEGORIES.map((c, i) =>
      prisma.category.create({
        data: { slug: c.slug, name: c.name, kind: "MARKETPLACE", sortOrder: i },
      }),
    ),
  );
  const marketCategoryBySlug = new Map(marketCategories.map((c) => [c.slug, c]));

  const businessCategories = await Promise.all(
    BUSINESS_CATEGORIES.map((c, i) =>
      prisma.category.create({
        data: { slug: c.slug, name: c.name, kind: "BUSINESS", sortOrder: i },
      }),
    ),
  );
  const businessCategoryBySlug = new Map(
    businessCategories.map((c) => [c.slug, c]),
  );

  // ---------------------------------------------------------------
  // Founding admin
  // ---------------------------------------------------------------
  console.info("Creating the founding admin…");

  const admin = await prisma.user.create({
    data: {
      name: ADMIN_NAME,
      email: ADMIN_EMAIL,
      phone: "+919840000001",
      role: "ADMIN",
      status: "ACTIVE",
      communityVerified: true,
      verifiedAt: daysAgo(120),
      emailVerified: daysAgo(120),
      chapterId: chapterBySlug.get("chennai")!.id,
      subCommunity: SUB_COMMUNITIES[0],
      nativePlace: "Kumbakonam",
      trustScore: 100,
      createdAt: daysAgo(120),
      lastActiveAt: new Date(),
    },
  });

  const moderator = await prisma.user.create({
    data: {
      name: "Lakshmi Narayanan",
      email: "lakshmi.moderator@example.com",
      phone: "+919840000002",
      role: "MODERATOR",
      status: "ACTIVE",
      communityVerified: true,
      verifiedAt: daysAgo(110),
      verifiedById: admin.id,
      chapterId: chapterBySlug.get("coimbatore")!.id,
      subCommunity: SUB_COMMUNITIES[1],
      trustScore: 80,
      createdAt: daysAgo(110),
      lastActiveAt: daysAgo(1),
    },
  });

  // ---------------------------------------------------------------
  // Members
  // ---------------------------------------------------------------
  console.info("Creating members…");

  const namePool = [
    ...MALE_NAMES.map((n) => ({ name: n, gender: "MALE" as const })),
    ...FEMALE_NAMES.map((n) => ({ name: n, gender: "FEMALE" as const })),
  ];

  const members: { id: string; gender: "MALE" | "FEMALE"; name: string }[] = [];
  const pendingMembers: { id: string; name: string }[] = [];

  for (let i = 0; i < namePool.length; i += 1) {
    const entry = namePool[i]!;
    const chapter = pick(chapters);
    const age = intBetween(23, 36);

    // A few accounts are deliberately left waiting so the approval queue
    // has something in it on first run.
    const isPending = i >= namePool.length - 5;

    const user = await prisma.user.create({
      data: {
        name: entry.name,
        email: emailFor(entry.name, i),
        phone: phoneNumber(i + 10),
        gender: entry.gender,
        dob: dobForAge(age),
        role: "MEMBER",
        status: isPending ? "PENDING" : "ACTIVE",
        communityVerified: !isPending,
        verifiedAt: isPending ? null : daysAgo(intBetween(5, 100)),
        verifiedById: isPending ? null : chance(0.5) ? admin.id : moderator.id,
        chapterId: chapter.id,
        subCommunity: pick(SUB_COMMUNITIES),
        nativePlace: pick(NATIVE_PLACES),
        trustScore: isPending ? 0 : intBetween(20, 90),
        createdAt: daysAgo(intBetween(1, 100)),
        lastActiveAt: daysAgo(intBetween(0, 14)),
      },
    });

    if (isPending) {
      pendingMembers.push({ id: user.id, name: user.name });
    } else {
      members.push({ id: user.id, gender: entry.gender, name: user.name });
    }
  }

  const activeMembers = members;

  // ---------------------------------------------------------------
  // Invites and vouches
  // ---------------------------------------------------------------
  console.info("Creating invites and vouch requests…");

  for (const [index, pendingMember] of pendingMembers.entries()) {
    const voucher = index === 0 ? admin : pick(activeMembers);

    const invite = await prisma.inviteCode.create({
      data: {
        code: `SEED${String(index + 1).padStart(4, "0")}`,
        createdById: voucher.id,
        maxUses: 1,
        usedCount: 1,
        note: `Invited ${pendingMember.name}`,
        createdAt: daysAgo(intBetween(2, 12)),
      },
    });

    await prisma.inviteRedemption.create({
      data: { inviteCodeId: invite.id, userId: pendingMember.id },
    });

    await prisma.vouchRequest.create({
      data: {
        voucherId: voucher.id,
        voucheeId: pendingMember.id,
        status: "PENDING",
        relationshipNote: pick([
          "Family friend",
          "From the temple",
          "School friend",
          "Cousin",
          "Neighbour",
        ]),
        createdAt: daysAgo(intBetween(1, 10)),
      },
    });
  }

  // Unused invite codes the admin can hand out.
  for (let i = 0; i < 4; i += 1) {
    await prisma.inviteCode.create({
      data: {
        code: `WELCOME${String(i + 1).padStart(3, "0")}`,
        createdById: admin.id,
        maxUses: 5,
        usedCount: 0,
        note: "Temple network handout",
        expiresAt: daysFromNow(90),
      },
    });
  }

  // Confirmed vouches between existing members, so the trust graph is not empty.
  for (const member of activeMembers) {
    if (!chance(0.6)) continue;
    const voucher = pick(activeMembers);
    if (voucher.id === member.id) continue;
    await prisma.vouchRequest
      .create({
        data: {
          voucherId: voucher.id,
          voucheeId: member.id,
          status: "CONFIRMED",
          relationshipNote: pick([
            "Known the family for years",
            "From the temple",
            "Studied together",
            "Business contact",
          ]),
          createdAt: daysAgo(intBetween(10, 90)),
          respondedAt: daysAgo(intBetween(1, 9)),
        },
      })
      .catch(() => undefined); // duplicate pair, harmless
  }

  // ---------------------------------------------------------------
  // Matrimony profiles
  // ---------------------------------------------------------------
  console.info("Creating matrimony profiles…");

  const profiles: { userId: string; profileId: string; gender: "MALE" | "FEMALE" }[] = [];

  for (const member of activeMembers) {
    if (!chance(0.8)) continue;

    const job = pick(PROFESSIONS);
    const isMale = member.gender === "MALE";
    const managedByParent = chance(0.25);

    const profile = await prisma.profile.create({
      data: {
        userId: member.id,
        education: job.education,
        educationLevel: pick([
          "BACHELORS",
          "BACHELORS",
          "MASTERS",
          "PROFESSIONAL",
          "DOCTORATE",
        ] as const),
        profession: job.title,
        employer: job.employer,
        incomeBand: pick([
          "L3_6",
          "L6_10",
          "L10_15",
          "L15_25",
          "PREFER_NOT_TO_SAY",
        ] as const),
        incomeVisible: chance(0.4),
        heightCm: isMale ? intBetween(165, 183) : intBetween(150, 170),
        maritalStatus: "NEVER_MARRIED",
        diet: pick(["VEGETARIAN", "VEGETARIAN", "EGGETARIAN", "NON_VEGETARIAN"] as const),
        aboutMe: pick(ABOUT_LINES),
        fatherOccupation: pick([
          "Retired government servant",
          "Businessman",
          "Teacher",
          "Advocate",
          "Farmer",
          "Bank employee",
        ]),
        motherOccupation: pick(["Homemaker", "Teacher", "Tailor", "Nurse"]),
        brothersCount: intBetween(0, 2),
        sistersCount: intBetween(0, 2),
        familyNote: pick(FAMILY_NOTES),
        prefAgeMin: isMale ? intBetween(21, 25) : intBetween(25, 29),
        prefAgeMax: isMale ? intBetween(28, 32) : intBetween(33, 38),
        prefHeightMinCm: isMale ? 150 : 165,
        prefEducationLevels: pickSome(
          ["BACHELORS", "MASTERS", "PROFESSIONAL"] as const,
          intBetween(1, 3),
        ),
        prefMaritalStatuses: ["NEVER_MARRIED"],
        prefSubCommunities: pickSome(SUB_COMMUNITIES, intBetween(1, 3)),
        prefNote: chance(0.5)
          ? "Family should be comfortable with the match. Horoscope matching preferred."
          : null,
        visibility: "ACTIVE",
        managedByType: managedByParent ? "PARENT" : "SELF",
        completeness: intBetween(65, 100),
        createdAt: daysAgo(intBetween(3, 80)),
        prefChapters: {
          connect: pickSome(chapters, intBetween(1, 3)).map((c) => ({ id: c.id })),
        },
      },
    });

    // Two photos each: one public headshot, one match-only.
    await prisma.profilePhoto.create({
      data: {
        profileId: profile.id,
        storageKey: `seed:portrait:${member.id}:1`,
        privacy: chance(0.4) ? "PUBLIC" : "BLURRED",
        isPrimary: true,
        sortOrder: 0,
        width: 800,
        height: 1000,
      },
    });
    await prisma.profilePhoto.create({
      data: {
        profileId: profile.id,
        storageKey: `seed:portrait:${member.id}:2`,
        privacy: "MATCH_ONLY",
        isPrimary: false,
        sortOrder: 1,
        width: 800,
        height: 1000,
      },
    });

    if (chance(0.7)) {
      await prisma.horoscope.create({
        data: {
          profileId: profile.id,
          birthStar: pick(BIRTH_STARS),
          rashi: pick(RASHIS),
          lagnam: pick(RASHIS),
          gothram: pick(["Bharadwaja", "Kashyapa", "Vasishta", "Atri", "Gautama"]),
          birthTime: `${String(intBetween(0, 23)).padStart(2, "0")}:${String(intBetween(0, 59)).padStart(2, "0")}`,
          birthPlace: pick(NATIVE_PLACES),
          visibleToMatchesOnly: chance(0.6),
        },
      });
    }

    profiles.push({
      userId: member.id,
      profileId: profile.id,
      gender: member.gender,
    });
  }

  // ---------------------------------------------------------------
  // Interests, matches and chat
  // ---------------------------------------------------------------
  console.info("Creating interests and conversations…");

  const men = profiles.filter((p) => p.gender === "MALE");
  const women = profiles.filter((p) => p.gender === "FEMALE");
  const seenPairs = new Set<string>();

  for (let i = 0; i < 30; i += 1) {
    const from = pick(men);
    const to = pick(women);
    const key = `${from.userId}:${to.userId}`;
    if (seenPairs.has(key)) continue;
    seenPairs.add(key);

    const roll = rand();
    const status = roll < 0.4 ? "ACCEPTED" : roll < 0.75 ? "PENDING" : "DECLINED";
    const createdAt = daysAgo(intBetween(1, 30));

    const interest = await prisma.interest.create({
      data: {
        fromUserId: from.userId,
        toUserId: to.userId,
        status,
        message:
          chance(0.6)
            ? "We think our families would get along. Would you like to talk?"
            : null,
        createdAt,
        respondedAt: status === "PENDING" ? null : createdAt,
        chatUnlockedAt: status === "ACCEPTED" ? createdAt : null,
      },
    });

    if (status !== "ACCEPTED") continue;

    const conversation = await prisma.conversation.create({
      data: {
        type: "MATRIMONY",
        interestId: interest.id,
        initiatorId: from.userId,
        createdAt,
        lastMessageAt: createdAt,
        participants: {
          create: [{ userId: from.userId }, { userId: to.userId }],
        },
      },
    });

    const script = [
      { from: from.userId, body: "Hello! Thank you for accepting. How are you?" },
      { from: to.userId, body: "Doing well, thank you. My parents saw your profile too." },
      { from: from.userId, body: "Shall we set up a call this weekend?" },
    ];

    for (const [index, line] of script.entries()) {
      if (index > 0 && !chance(0.8)) break;
      await prisma.message.create({
        data: {
          conversationId: conversation.id,
          senderId: line.from,
          body: line.body,
          createdAt: new Date(createdAt.getTime() + index * 3600_000),
        },
      });
    }

    await prisma.conversation.update({
      where: { id: conversation.id },
      data: { lastMessageAt: new Date(createdAt.getTime() + 2 * 3600_000) },
    });
  }

  // ---------------------------------------------------------------
  // Marketplace
  // ---------------------------------------------------------------
  console.info("Creating listings…");

  const createdListings: { id: string; sellerId: string }[] = [];

  for (const [index, item] of LISTINGS.entries()) {
    const seller = pick(activeMembers);
    const category = marketCategoryBySlug.get(item.category)!;
    const chapter = pick(chapters);
    const sold = chance(0.15);

    const listing = await prisma.listing.create({
      data: {
        sellerId: seller.id,
        title: item.title,
        description: item.note,
        categoryId: category.id,
        tradeType: item.trade,
        priceMinor: item.price,
        negotiable: chance(0.5),
        tradeWanted:
          item.trade === "TRADE" ? "Open to reasonable swaps" : null,
        status: sold ? "SOLD" : "ACTIVE",
        soldAt: sold ? daysAgo(intBetween(1, 10)) : null,
        chapterId: chapter.id,
        locationText: chapter.city,
        viewCount: intBetween(4, 220),
        createdAt: daysAgo(intBetween(0, 45)),
        images: {
          create: [
            {
              storageKey: `seed:listing:${index}:1`,
              sortOrder: 0,
              width: 1200,
              height: 900,
            },
          ],
        },
      },
    });

    createdListings.push({ id: listing.id, sellerId: seller.id });
  }

  // A few marketplace enquiry threads.
  for (let i = 0; i < 8; i += 1) {
    const listing = pick(createdListings);
    const buyer = pick(activeMembers);
    if (buyer.id === listing.sellerId) continue;

    const createdAt = daysAgo(intBetween(1, 20));
    const conversation = await prisma.conversation
      .create({
        data: {
          type: "MARKETPLACE",
          listingId: listing.id,
          initiatorId: buyer.id,
          createdAt,
          lastMessageAt: createdAt,
          participants: {
            create: [{ userId: buyer.id }, { userId: listing.sellerId }],
          },
        },
      })
      .catch(() => null); // duplicate (listing, buyer) pair

    if (!conversation) continue;

    await prisma.message.create({
      data: {
        conversationId: conversation.id,
        senderId: buyer.id,
        body: "Is this still available? Can I come and see it this weekend?",
        createdAt,
      },
    });
    await prisma.message.create({
      data: {
        conversationId: conversation.id,
        senderId: listing.sellerId,
        body: "Yes, still available. Saturday afternoon works for me.",
        createdAt: new Date(createdAt.getTime() + 5400_000),
      },
    });
  }

  // Ratings on the sold listings.
  const soldListings = await prisma.listing.findMany({
    where: { status: "SOLD" },
    select: { id: true, sellerId: true },
  });

  for (const listing of soldListings) {
    const buyer = pick(activeMembers);
    if (buyer.id === listing.sellerId) continue;
    await prisma.transactionRating
      .create({
        data: {
          listingId: listing.id,
          raterId: buyer.id,
          rateeId: listing.sellerId,
          raterSide: "BUYER",
          stars: intBetween(4, 5),
          comment: pick([
            "Exactly as described. Straightforward to deal with.",
            "Very helpful, held it for me for two days.",
            "Good condition, fair price.",
          ]),
        },
      })
      .catch(() => undefined);
  }

  // ---------------------------------------------------------------
  // Business directory
  // ---------------------------------------------------------------
  console.info("Creating the business directory…");

  for (const biz of BUSINESSES) {
    const owner = pick(activeMembers);
    await prisma.business.create({
      data: {
        ownerId: owner.id,
        name: biz.name,
        categoryId: businessCategoryBySlug.get(biz.category)!.id,
        description: biz.description,
        phone: biz.phone,
        website: biz.website,
        chapterId: chapterBySlug.get(biz.chapter)!.id,
        status: "ACTIVE",
        verified: chance(0.7),
        verifiedAt: daysAgo(intBetween(5, 60)),
        verifiedById: admin.id,
        createdAt: daysAgo(intBetween(10, 90)),
      },
    });
  }

  // One pending business so the moderation queue is not empty.
  await prisma.business.create({
    data: {
      ownerId: pick(activeMembers).id,
      name: "New Sri Balaji Sweets",
      categoryId: businessCategoryBySlug.get("biz-catering")!.id,
      description:
        "Sweets and savouries for functions. Just started, taking orders from next month.",
      phone: "+919845566778",
      chapterId: chapterBySlug.get("salem")!.id,
      status: "PENDING",
    },
  });

  // ---------------------------------------------------------------
  // Events
  // ---------------------------------------------------------------
  console.info("Creating events…");

  for (const item of EVENTS) {
    const event = await prisma.event.create({
      data: {
        title: item.title,
        slug: item.slug,
        description: item.description,
        organizerId: chance(0.5) ? admin.id : moderator.id,
        startsAt: daysFromNow(item.daysFromNow),
        endsAt: daysFromNow(item.daysFromNow),
        locationText: item.location,
        chapterId: chapterBySlug.get(item.chapter)!.id,
        capacity: intBetween(40, 200),
        status: "PUBLISHED",
        createdAt: daysAgo(intBetween(5, 30)),
      },
    });

    for (const member of pickSome(activeMembers, intBetween(4, 14))) {
      await prisma.eventRsvp
        .create({
          data: {
            eventId: event.id,
            userId: member.id,
            status: chance(0.8) ? "GOING" : "MAYBE",
            guests: intBetween(0, 3),
          },
        })
        .catch(() => undefined);
    }
  }

  // ---------------------------------------------------------------
  // Done
  // ---------------------------------------------------------------
  const counts = {
    members: await prisma.user.count(),
    profiles: await prisma.profile.count(),
    listings: await prisma.listing.count(),
    businesses: await prisma.business.count(),
    events: await prisma.event.count(),
    conversations: await prisma.conversation.count(),
    pendingApprovals: await prisma.user.count({ where: { status: "PENDING" } }),
  };

  console.info("\nSeeded:");
  for (const [key, value] of Object.entries(counts)) {
    console.info(`  ${key.padEnd(18)} ${value}`);
  }
  console.info(`\nAdmin account: ${ADMIN_EMAIL}`);
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
