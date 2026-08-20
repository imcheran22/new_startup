/**
 * Bulk-imports real community members from a CSV.
 *
 * This is how you seed the platform before launch, from a list collected via
 * the temple network or a spreadsheet a family member kept.
 *
 *   npm run import:members -- --file members.csv --dry-run
 *   npm run import:members -- --file members.csv
 *
 * Expected columns (header row required, order does not matter, extra
 * columns are ignored):
 *
 *   name          required
 *   email         optional, but needed for Google sign-in
 *   phone         optional, any format — normalised to E.164
 *   gender        MALE | FEMALE | OTHER
 *   dob           YYYY-MM-DD
 *   chapter       chapter slug or city name, e.g. "chennai" or "Chennai"
 *   subCommunity  free text
 *   nativePlace   free text
 *   status        ACTIVE | PENDING   (default PENDING)
 *
 * Rows are matched on email first, then phone, so re-running updates rather
 * than duplicating. Nothing is deleted, ever.
 *
 * Members imported as ACTIVE are marked community-verified with the importing
 * admin recorded as the voucher — you are vouching for this whole list, so
 * only import people the community actually knows.
 */
import "dotenv/config";

import { readFile } from "node:fs/promises";

import { PrismaPg } from "@prisma/adapter-pg";

import type { Gender, MemberStatus } from "../src/generated/prisma/enums";
import { PrismaClient } from "../src/generated/prisma/client";
import { normalisePhone } from "../src/lib/utils";

function arg(flag: string): string | undefined {
  const index = process.argv.indexOf(flag);
  if (index === -1) return undefined;
  return process.argv[index + 1];
}

const hasFlag = (flag: string): boolean => process.argv.includes(flag);

/**
 * A small CSV reader that handles quoted fields, escaped quotes and newlines
 * inside quotes. Enough for spreadsheet exports, and no dependency.
 */
function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;

  const pushCell = () => {
    row.push(cell.trim());
    cell = "";
  };
  const pushRow = () => {
    if (row.length > 0) rows.push(row);
    row = [];
  };

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i]!;

    if (inQuotes) {
      if (char === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        cell += char;
      }
      continue;
    }

    if (char === '"') inQuotes = true;
    else if (char === ",") pushCell();
    else if (char === "\r") continue;
    else if (char === "\n") {
      pushCell();
      pushRow();
    } else cell += char;
  }

  pushCell();
  pushRow();

  const header = rows.shift();
  if (!header) return [];

  const keys = header.map((h) => h.trim().toLowerCase());

  return rows
    .filter((r) => r.some((value) => value.length > 0))
    .map((r) => {
      const record: Record<string, string> = {};
      keys.forEach((key, index) => {
        record[key] = r[index] ?? "";
      });
      return record;
    });
}

function parseDob(value: string): Date | null {
  if (!value) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const [, y, m, d] = match;
  const date = new Date(Date.UTC(Number(y), Number(m) - 1, Number(d)));
  return Number.isNaN(date.getTime()) ? null : date;
}

async function main(): Promise<void> {
  const file = arg("--file");
  const dryRun = hasFlag("--dry-run");
  const adminEmail = arg("--as");

  if (!file) {
    console.error(
      'Usage: npm run import:members -- --file members.csv [--as admin@example.com] [--dry-run]',
    );
    process.exit(1);
  }

  const connectionString =
    process.env.DIRECT_DATABASE_URL ?? process.env.DATABASE_URL;
  if (!connectionString) {
    console.error("DATABASE_URL is not set.");
    process.exit(1);
  }

  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString }),
  });

  try {
    const admin = adminEmail
      ? await prisma.user.findUnique({
          where: { email: adminEmail.toLowerCase() },
          select: { id: true, name: true, role: true },
        })
      : await prisma.user.findFirst({
          where: { role: "ADMIN" },
          orderBy: { createdAt: "asc" },
          select: { id: true, name: true, role: true },
        });

    if (!admin || admin.role !== "ADMIN") {
      console.error(
        "No admin account found to attribute this import to. Run bootstrap:admin first.",
      );
      process.exit(1);
    }

    const chapters = await prisma.chapter.findMany({
      select: { id: true, slug: true, name: true, city: true },
    });
    const chapterByKey = new Map<string, string>();
    for (const chapter of chapters) {
      chapterByKey.set(chapter.slug.toLowerCase(), chapter.id);
      chapterByKey.set(chapter.name.toLowerCase(), chapter.id);
      chapterByKey.set(chapter.city.toLowerCase(), chapter.id);
    }

    const rows = parseCsv(await readFile(file, "utf8"));
    console.info(`Read ${rows.length} rows from ${file}\n`);

    let created = 0;
    let updated = 0;
    const skipped: string[] = [];

    for (const [index, row] of rows.entries()) {
      const line = index + 2; // header is line 1
      const name = row.name?.trim();

      if (!name) {
        skipped.push(`line ${line}: no name`);
        continue;
      }

      const email = row.email?.trim().toLowerCase() || null;
      const phone = row.phone ? normalisePhone(row.phone) : null;

      if (row.phone && !phone) {
        skipped.push(`line ${line} (${name}): phone "${row.phone}" is not valid`);
        continue;
      }
      if (!email && !phone) {
        skipped.push(`line ${line} (${name}): needs an email or a phone`);
        continue;
      }

      const chapterKey = row.chapter?.trim().toLowerCase();
      const chapterId = chapterKey ? (chapterByKey.get(chapterKey) ?? null) : null;
      if (chapterKey && !chapterId) {
        skipped.push(`line ${line} (${name}): unknown chapter "${row.chapter}"`);
        continue;
      }

      const genderRaw = row.gender?.trim().toUpperCase();
      const gender: Gender | null =
        genderRaw === "MALE" || genderRaw === "FEMALE" || genderRaw === "OTHER"
          ? genderRaw
          : null;

      const statusRaw = row.status?.trim().toUpperCase();
      const status: MemberStatus = statusRaw === "ACTIVE" ? "ACTIVE" : "PENDING";
      const active = status === "ACTIVE";

      const existing = await prisma.user.findFirst({
        where: {
          OR: [
            ...(email ? [{ email }] : []),
            ...(phone ? [{ phone }] : []),
          ],
        },
        select: { id: true },
      });

      const data = {
        name,
        email,
        phone,
        gender,
        dob: parseDob(row.dob ?? ""),
        chapterId,
        subCommunity: row.subcommunity?.trim() || null,
        nativePlace: row.nativeplace?.trim() || null,
        status,
        communityVerified: active,
        ...(active
          ? { verifiedAt: new Date(), verifiedById: admin.id }
          : {}),
      };

      if (dryRun) {
        console.info(
          `  ${existing ? "update" : "create"}  ${name.padEnd(24)} ${email ?? phone} ${status}`,
        );
        if (existing) updated += 1;
        else created += 1;
        continue;
      }

      if (existing) {
        await prisma.user.update({ where: { id: existing.id }, data });
        updated++;
      } else {
        await prisma.user.create({ data });
        created++;
      }
    }

    if (!dryRun && created + updated > 0) {
      await prisma.auditLog.create({
        data: {
          actorId: admin.id,
          action: "members_imported",
          metadata: { file, created, updated, skipped: skipped.length },
        },
      });
    }

    console.info(
      `\n${dryRun ? "[dry run] " : ""}${created} created, ${updated} updated, ${skipped.length} skipped`,
    );

    if (skipped.length > 0) {
      console.info("\nSkipped rows:");
      for (const reason of skipped) console.info(`  ${reason}`);
    }

    if (dryRun) {
      console.info("\nNothing was written. Re-run without --dry-run to apply.");
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
