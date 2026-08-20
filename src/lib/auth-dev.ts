import Credentials from "next-auth/providers/credentials";

import { prisma } from "@/lib/prisma";

/**
 * LOCAL-ONLY SIGN-IN. Never reachable in production.
 *
 * Google sign-in needs an OAuth client, which needs a Google Cloud project.
 * Until that exists, this provider lets you sign in as any seeded member so
 * the whole app can be explored end to end.
 *
 * Three independent locks, all of which must be open:
 *
 *   1. `NODE_ENV !== "production"` — a production build never registers it.
 *   2. `AUTH_DEV_LOGIN_ENABLED === "true"` — an explicit opt-in.
 *   3. `VERCEL` unset — refuses to run on a deployment even in preview mode.
 *
 * If any lock is shut the provider is not added to the providers array at
 * all, so there is no endpoint to probe. Delete this file once Google
 * sign-in is configured; nothing else imports it.
 */
export const devLoginEnabled =
  process.env.NODE_ENV !== "production" &&
  process.env.AUTH_DEV_LOGIN_ENABLED === "true" &&
  !process.env.VERCEL;

export const devLoginProvider = Credentials({
  id: "dev-login",
  name: "Local development",
  credentials: {
    userId: { label: "Member", type: "text" },
  },
  async authorize(raw) {
    if (!devLoginEnabled) return null;

    const userId = typeof raw?.userId === "string" ? raw.userId : "";
    if (!userId) return null;

    const user = await prisma.user.findUnique({
      where: { id: userId },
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

    if (!user) return null;

    await prisma.user.update({
      where: { id: user.id },
      data: { lastActiveAt: new Date() },
    });

    return user;
  },
});
