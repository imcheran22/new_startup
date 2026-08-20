import "server-only";

import { createHmac, randomInt, timingSafeEqual } from "node:crypto";

import { serverEnv } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import { getSmsProvider } from "@/lib/sms";

/**
 * Phone one-time passcodes.
 *
 * Security decisions made here, flagged for review:
 *
 *  1. Codes are 6 digits from `crypto.randomInt` (uniform, CSPRNG-backed) —
 *     not Math.random.
 *  2. Only an HMAC of the code is stored, keyed by OTP_HASH_SECRET and bound
 *     to the destination phone number. A database leak does not hand over
 *     live codes, and a code issued for one number cannot be replayed
 *     against another.
 *  3. Comparison is timing-safe.
 *  4. Requesting a new code invalidates every outstanding code for that
 *     phone, so only the newest one works.
 *  5. Attempts are counted per code and the code is burned after
 *     OTP_MAX_ATTEMPTS wrong guesses — 6 digits is only a million
 *     possibilities, so throttling is what makes it safe, not entropy.
 *  6. Request throttling is per phone: a 60s cooldown and a cap per window.
 *     This is deliberately DB-backed rather than in-memory, because serverless
 *     instances do not share memory. Phase 5 adds an IP-level limit too.
 *  7. IPs are stored hashed, never raw.
 */

const CODE_LENGTH = 6;
const RESEND_COOLDOWN_SECONDS = 60;
const MAX_REQUESTS_PER_WINDOW = 5;
const REQUEST_WINDOW_MINUTES = 15;

function generateCode(): string {
  const max = 10 ** CODE_LENGTH;
  return randomInt(0, max).toString().padStart(CODE_LENGTH, "0");
}

function otpSecret(): string {
  const { OTP_HASH_SECRET } = serverEnv();
  if (!OTP_HASH_SECRET) {
    throw new Error(
      'OTP_HASH_SECRET is required when AUTH_PHONE_OTP_ENABLED="true".',
    );
  }
  return OTP_HASH_SECRET;
}

/** HMAC the code together with the phone it was issued for. */
function hashCode(phone: string, code: string): string {
  return createHmac("sha256", otpSecret())
    .update(`${phone}:${code}`)
    .digest("hex");
}

export function hashIp(ip: string): string {
  return createHmac("sha256", otpSecret()).update(ip).digest("hex");
}

function safeEquals(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

export type RequestOtpResult =
  | { ok: true; expiresAt: Date }
  | { ok: false; reason: "cooldown"; retryAfterSeconds: number }
  | { ok: false; reason: "rate_limited"; retryAfterSeconds: number }
  | { ok: false; reason: "send_failed" };

export async function requestOtp(
  phone: string,
  ip?: string,
): Promise<RequestOtpResult> {
  const { OTP_TTL_MINUTES } = serverEnv();
  const now = new Date();

  const windowStart = new Date(
    now.getTime() - REQUEST_WINDOW_MINUTES * 60_000,
  );

  const recent = await prisma.otpRequest.findMany({
    where: { phone, createdAt: { gte: windowStart } },
    orderBy: { createdAt: "desc" },
    select: { createdAt: true },
  });

  const newest = recent[0];
  if (newest) {
    const elapsed = (now.getTime() - newest.createdAt.getTime()) / 1000;
    if (elapsed < RESEND_COOLDOWN_SECONDS) {
      return {
        ok: false,
        reason: "cooldown",
        retryAfterSeconds: Math.ceil(RESEND_COOLDOWN_SECONDS - elapsed),
      };
    }
  }

  if (recent.length >= MAX_REQUESTS_PER_WINDOW) {
    const oldest = recent[recent.length - 1]!;
    const retryAfterSeconds = Math.ceil(
      (oldest.createdAt.getTime() +
        REQUEST_WINDOW_MINUTES * 60_000 -
        now.getTime()) /
        1000,
    );
    return {
      ok: false,
      reason: "rate_limited",
      retryAfterSeconds: Math.max(retryAfterSeconds, 1),
    };
  }

  const code = generateCode();
  const expiresAt = new Date(now.getTime() + OTP_TTL_MINUTES * 60_000);

  // Burn any outstanding codes for this phone before issuing a new one.
  await prisma.otpRequest.updateMany({
    where: { phone, consumedAt: null },
    data: { consumedAt: now },
  });

  const record = await prisma.otpRequest.create({
    data: {
      phone,
      codeHash: hashCode(phone, code),
      expiresAt,
      ipHash: ip ? hashIp(ip) : null,
    },
    select: { id: true },
  });

  try {
    await getSmsProvider().sendOtp({
      to: phone,
      code,
      ttlMinutes: OTP_TTL_MINUTES,
    });
  } catch (error) {
    // Do not leave a live code behind if delivery failed.
    await prisma.otpRequest.update({
      where: { id: record.id },
      data: { consumedAt: new Date() },
    });
    console.error("[otp] SMS delivery failed", error);
    return { ok: false, reason: "send_failed" };
  }

  return { ok: true, expiresAt };
}

export type VerifyOtpResult =
  | { ok: true }
  | { ok: false; reason: "no_code" | "expired" | "too_many_attempts" | "invalid" };

export async function verifyOtp(
  phone: string,
  code: string,
): Promise<VerifyOtpResult> {
  const { OTP_MAX_ATTEMPTS } = serverEnv();
  const now = new Date();

  const record = await prisma.otpRequest.findFirst({
    where: { phone, consumedAt: null },
    orderBy: { createdAt: "desc" },
  });

  if (!record) return { ok: false, reason: "no_code" };

  if (record.expiresAt <= now) {
    await prisma.otpRequest.update({
      where: { id: record.id },
      data: { consumedAt: now },
    });
    return { ok: false, reason: "expired" };
  }

  if (record.attempts >= OTP_MAX_ATTEMPTS) {
    await prisma.otpRequest.update({
      where: { id: record.id },
      data: { consumedAt: now },
    });
    return { ok: false, reason: "too_many_attempts" };
  }

  const matches = safeEquals(record.codeHash, hashCode(phone, code));

  if (!matches) {
    const updated = await prisma.otpRequest.update({
      where: { id: record.id },
      data: { attempts: { increment: 1 } },
      select: { attempts: true },
    });
    if (updated.attempts >= OTP_MAX_ATTEMPTS) {
      await prisma.otpRequest.update({
        where: { id: record.id },
        data: { consumedAt: new Date() },
      });
    }
    return { ok: false, reason: "invalid" };
  }

  await prisma.otpRequest.update({
    where: { id: record.id },
    data: { consumedAt: now },
  });

  return { ok: true };
}
