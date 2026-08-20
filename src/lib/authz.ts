import "server-only";

import { redirect } from "next/navigation";

import type { MemberStatus, Role } from "@/generated/prisma/enums";
import { auth } from "@/lib/auth";

/**
 * Server-side access control.
 *
 * These helpers — not `middleware.ts` — are the real security boundary.
 * Middleware only produces friendly redirects; it can be bypassed by a
 * direct request to a route handler or a server action, so every protected
 * page and mutation calls one of these.
 */

export interface SessionUser {
  id: string;
  name: string | null;
  email: string | null;
  image: string | null;
  phone: string | null;
  role: Role;
  status: MemberStatus;
  communityVerified: boolean;
}

/** Increasing privilege. A guard for MODERATOR also admits ADMIN. */
const ROLE_RANK: Record<Role, number> = {
  MEMBER: 0,
  MODERATOR: 1,
  ADMIN: 2,
};

export function roleAtLeast(actual: Role, required: Role): boolean {
  return ROLE_RANK[actual] >= ROLE_RANK[required];
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const session = await auth();
  if (!session?.user?.id) return null;
  return session.user as SessionUser;
}

/** Signed in, in any state. Redirects to sign-in otherwise. */
export async function requireUser(
  returnTo?: string,
): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) {
    const target = returnTo
      ? `/signin?callbackUrl=${encodeURIComponent(returnTo)}`
      : "/signin";
    redirect(target);
  }
  return user;
}

/**
 * Signed in AND approved into the community. This is the gate for everything
 * that shows member data: matrimony profiles, listings, the directory.
 */
export async function requireActiveMember(
  returnTo?: string,
): Promise<SessionUser> {
  const user = await requireUser(returnTo);

  if (user.status === "PENDING") redirect("/pending");
  if (user.status !== "ACTIVE") redirect("/signin?code=account_blocked");

  return user;
}

export async function requireRole(
  required: Role,
  returnTo?: string,
): Promise<SessionUser> {
  const user = await requireUser(returnTo);

  if (!roleAtLeast(user.role, required)) {
    // Not "403" — an unauthorised visitor should not learn that /admin exists.
    redirect("/");
  }

  return user;
}

export const requireAdmin = (returnTo?: string) =>
  requireRole("ADMIN", returnTo);
export const requireModerator = (returnTo?: string) =>
  requireRole("MODERATOR", returnTo);
