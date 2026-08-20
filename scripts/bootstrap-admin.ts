/**
 * Creates (or promotes) the first admin account.
 *
 * There is no open signup, so the very first member has to be created out of
 * band — otherwise nobody can approve anybody. Run this once after the first
 * migration, then sign in with that Google account.
 *
 *   npm run bootstrap:admin -- --email "you@gmail.com" --name "Your Name"
 *
 * The email must match the Google account you will sign in with — that is
 * what the sign-in callback looks up. Safe to re-run: it upserts on email.
 */
import "dotenv/config";

import { PrismaNeon } from "@prisma/adapter-neon";

import { PrismaClient } from "../src/generated/prisma/client";
import { normalisePhone } from "../src/lib/utils";

function arg(flag: string): string | undefined {
  const index = process.argv.indexOf(flag);
  if (index === -1) return undefined;
  return process.argv[index + 1];
}

const USAGE =
  'Usage: npm run bootstrap:admin -- --email "you@gmail.com" --name "Your Name" [--phone "+919876543210"]';

async function main(): Promise<void> {
  const rawEmail = arg("--email");
  const name = arg("--name");
  const rawPhone = arg("--phone");

  if (!rawEmail || !name) {
    console.error(USAGE);
    process.exit(1);
  }

  const email = rawEmail.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    console.error(`"${rawEmail}" is not a valid email address.`);
    process.exit(1);
  }

  let phone: string | null = null;
  if (rawPhone) {
    phone = normalisePhone(rawPhone);
    if (!phone) {
      console.error(`"${rawPhone}" is not a valid phone number.`);
      process.exit(1);
    }
  }

  const connectionString =
    process.env.DIRECT_DATABASE_URL ?? process.env.DATABASE_URL;
  if (!connectionString) {
    console.error("DATABASE_URL is not set.");
    process.exit(1);
  }

  const prisma = new PrismaClient({
    adapter: new PrismaNeon({ connectionString }),
  });

  try {
    const shared = {
      name,
      role: "ADMIN",
      status: "ACTIVE",
      communityVerified: true,
      verifiedAt: new Date(),
      ...(phone ? { phone } : {}),
    } as const;

    const user = await prisma.user.upsert({
      where: { email },
      update: shared,
      create: { email, ...shared },
      select: { id: true, name: true, email: true, role: true },
    });

    await prisma.auditLog.create({
      data: {
        actorId: user.id,
        action: "bootstrap_admin",
        targetType: "USER",
        targetId: user.id,
        metadata: { via: "scripts/bootstrap-admin.ts" },
      },
    });

    console.info(
      `Admin ready: ${user.name} (${user.email}) — sign in at /signin with this Google account.`,
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
