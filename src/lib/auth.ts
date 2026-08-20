import NextAuth, { CredentialsSignin, type NextAuthConfig } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";

import { authConfig } from "@/lib/auth.config";
import { devLoginEnabled, devLoginProvider } from "@/lib/auth-dev";
import { claimFirstAdmin } from "@/lib/bootstrap";
import { createMemberFromInvite } from "@/lib/invites";
import { prisma } from "@/lib/prisma";
import { verifyOtp } from "@/lib/otp";
import { normalisePhone } from "@/lib/utils";
import { publicEnv } from "@/lib/public-env";

/**
 * Full auth configuration. Imported by server components, route handlers and
 * server actions — never by proxy.ts (see auth.config.ts for why).
 *
 * Security decisions flagged for review:
 *
 *  1. Google is the only live sign-in method. It costs nothing, has no
 *     volume cap, and means this app never stores a credential of any kind.
 *  2. There is NO Prisma adapter. Auth.js adapters create a user row on first
 *     OAuth sign-in, which would defeat invite-only membership. Instead the
 *     `signIn` callback refuses anyone who is not already a member, and the
 *     `jwt` callback maps the Google identity onto our own user row.
 *  3. Identity is matched on Google's verified email. `email_verified` is
 *     checked explicitly — matching on an unverified email would let someone
 *     claim a member's account by registering that address elsewhere.
 *  4. Session strategy is JWT. `role`, `status` and `communityVerified` ride
 *     on the token so the proxy can redirect without a database round trip,
 *     but they are re-read from the database every CLAIMS_TTL_MS. A
 *     suspension therefore takes effect within five minutes rather than
 *     instantly; anything that must be instant re-checks at the point of
 *     action.
 *  5. Phone OTP is built but dormant. It only registers as a provider when
 *     AUTH_PHONE_OTP_ENABLED="true", so while SMS is off there is no
 *     credentials endpoint to attack.
 */

const CLAIMS_TTL_MS = 5 * 60 * 1000;

export const phoneOtpEnabled = process.env.AUTH_PHONE_OTP_ENABLED === "true";

/** Surfaced to the sign-in page as `?code=...`. */
export class OtpSignInError extends CredentialsSignin {
  override code: string;

  constructor(code: string) {
    super(code);
    this.code = code;
  }
}

const phoneOtpProvider = Credentials({
  id: "phone-otp",
  name: "Phone",
  credentials: {
    phone: { label: "Phone", type: "tel" },
    code: { label: "Code", type: "text" },
  },
  async authorize(raw) {
    const phoneInput = typeof raw?.phone === "string" ? raw.phone : "";
    const codeInput = typeof raw?.code === "string" ? raw.code : "";

    const phone = normalisePhone(phoneInput, publicEnv.defaultCountryCode);
    if (!phone || !/^\d{6}$/.test(codeInput)) {
      throw new OtpSignInError("invalid_code");
    }

    const verification = await verifyOtp(phone, codeInput);
    if (!verification.ok) {
      throw new OtpSignInError(
        verification.reason === "too_many_attempts"
          ? "too_many_attempts"
          : verification.reason === "expired"
            ? "expired"
            : "invalid_code",
      );
    }

    const user = await prisma.user.findUnique({
      where: { phone },
      select: {
        id: true,
        name: true,
        email: true,
        image: true,
        phone: true,
        role: true,
        status: true,
        communityVerified: true,
      },
    });

    // The code was correct but nobody has this number yet. Signup is
    // invite-gated, so this is not an implicit registration.
    if (!user) throw new OtpSignInError("no_account");

    if (user.status === "SUSPENDED" || user.status === "REJECTED") {
      throw new OtpSignInError("account_blocked");
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { phoneVerifiedAt: new Date(), lastActiveAt: new Date() },
    });

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      image: user.image,
      phone: user.phone,
      role: user.role,
      status: user.status,
      communityVerified: user.communityVerified,
    };
  },
});

const googleConfigured = Boolean(
  process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET,
);

const providers: NextAuthConfig["providers"] = [];

// Registering Google without credentials makes every sign-in attempt fail
// with an opaque configuration error, so only add it once it is set up.
if (googleConfigured) {
  providers.push(Google({ allowDangerousEmailAccountLinking: false }));
}

if (phoneOtpEnabled) providers.push(phoneOtpProvider);
if (devLoginEnabled) providers.push(devLoginProvider);

export { googleConfigured };

/** Google's `email` claim is only trustworthy when `email_verified` is true. */
function verifiedGoogleEmail(profile: unknown): string | null {
  if (typeof profile !== "object" || profile === null) return null;
  const p = profile as { email?: unknown; email_verified?: unknown };
  if (p.email_verified !== true) return null;
  return typeof p.email === "string" ? p.email.toLowerCase() : null;
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers,
  callbacks: {
    ...authConfig.callbacks,

    async signIn({ account, profile }) {
      if (account?.provider !== "google") return true;

      const email = verifiedGoogleEmail(profile);
      if (!email) return "/signin?code=unverified_email";

      const existing = await prisma.user.findUnique({
        where: { email },
        select: { status: true },
      });

      if (!existing) {
        // A brand new deployment has no admin yet, and no way to make one
        // without a terminal. BOOTSTRAP_ADMIN_EMAIL closes that gap once.
        if (await claimFirstAdmin(email)) return true;

        // Otherwise membership is by invitation. A valid Google account is
        // not a ticket in — but a valid invite code is, into the waiting room.
        const joined = await createMemberFromInvite({
          email,
          name: typeof profile?.name === "string" ? profile.name : null,
          image: typeof profile?.picture === "string" ? profile.picture : null,
        });
        return joined ? true : "/signin?code=no_account";
      }

      if (existing.status === "SUSPENDED" || existing.status === "REJECTED") {
        return "/signin?code=account_blocked";
      }

      return true;
    },

    async jwt({ token, user, account, trigger }) {
      // --- Google sign-in: map the provider identity onto our own row ---
      if (account?.provider === "google") {
        const email = (user?.email ?? token.email ?? "").toLowerCase();
        if (!email) return {};

        const dbUser = await prisma.user.findUnique({
          where: { email },
          select: {
            id: true,
            name: true,
            image: true,
            phone: true,
            role: true,
            status: true,
            communityVerified: true,
            emailVerified: true,
          },
        });

        // signIn already rejected unknown emails; this is belt and braces.
        if (!dbUser) return {};

        await prisma.user.update({
          where: { id: dbUser.id },
          data: {
            lastActiveAt: new Date(),
            emailVerified: dbUser.emailVerified ?? new Date(),
            // Only fill a gap — never overwrite a photo an admin curated.
            ...(dbUser.image ? {} : { image: user?.image ?? null }),
          },
        });

        token.sub = dbUser.id;
        token.name = dbUser.name;
        token.email = email;
        token.picture = dbUser.image ?? user?.image ?? null;
        token.phone = dbUser.phone;
        token.role = dbUser.role;
        token.status = dbUser.status;
        token.communityVerified = dbUser.communityVerified;
        token.refreshedAt = Date.now();
        return token;
      }

      // --- Phone OTP sign-in: `authorize` already returned our row ---
      if (user) {
        token.sub = user.id;
        token.role = user.role;
        token.status = user.status;
        token.communityVerified = user.communityVerified;
        token.phone = user.phone ?? null;
        token.refreshedAt = Date.now();
        return token;
      }

      // --- Existing session: refresh the claims periodically ---
      const stale =
        typeof token.refreshedAt !== "number" ||
        Date.now() - token.refreshedAt > CLAIMS_TTL_MS;

      if (trigger === "update" || stale) {
        if (!token.sub) return token;

        const fresh = await prisma.user.findUnique({
          where: { id: token.sub },
          select: {
            name: true,
            phone: true,
            role: true,
            status: true,
            communityVerified: true,
          },
        });

        // Account deleted out from under an existing session.
        if (!fresh) return {};

        token.name = fresh.name;
        token.phone = fresh.phone;
        token.role = fresh.role;
        token.status = fresh.status;
        token.communityVerified = fresh.communityVerified;
        token.refreshedAt = Date.now();
      }

      return token;
    },
  },
});
