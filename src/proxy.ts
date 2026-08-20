import NextAuth from "next-auth";
import type { NextRequest } from "next/server";

import authConfig, { isPublicPath } from "@/lib/auth.config";
import { missingCoreConfig } from "@/lib/db-url";

/**
 * Coarse redirect layer — NOT the security boundary.
 *
 * Next 16 renamed this file convention from `middleware` to `proxy`; the
 * behaviour is unchanged. It runs on the Edge runtime with a decoded JWT and
 * no database access, so that signed-out visitors get bounced to the sign-in
 * page instead of a flash of an empty dashboard. Real enforcement happens in
 * `lib/authz.ts`, which every protected page and mutation calls.
 */
const { auth } = NextAuth(authConfig);

const authProxy = auth((req) => {
  const { pathname, search } = req.nextUrl;

  if (isPublicPath(pathname)) return;

  if (!req.auth?.user) {
    const signInUrl = new URL("/signin", req.nextUrl.origin);
    signInUrl.searchParams.set("callbackUrl", `${pathname}${search}`);
    return Response.redirect(signInUrl);
  }

  const { status, role } = req.auth.user;

  // Approved-member areas. `/pending` and `/account` stay reachable so a
  // waiting member can still see their status and sign out.
  const memberOnly =
    !pathname.startsWith("/pending") && !pathname.startsWith("/account");

  if (status === "PENDING" && memberOnly) {
    return Response.redirect(new URL("/pending", req.nextUrl.origin));
  }

  if (
    pathname.startsWith("/admin") &&
    role !== "ADMIN" &&
    role !== "MODERATOR"
  ) {
    return Response.redirect(new URL("/", req.nextUrl.origin));
  }
});

/**
 * Guard the unconfigured case before anything else runs.
 *
 * Short-circuiting in the root layout is not enough: a page's own server
 * component still executes, so the public landing page queried for its stats
 * and answered 500 while the layout was busy rendering the setup screen.
 * Here nothing downstream runs at all — no page, and no auth, which is the
 * point for the AUTH_SECRET case: letting the request reach the OAuth callback
 * is exactly what produces the opaque "server configuration" error.
 *
 * Costs one environment lookup per request once everything is set.
 */
export default function proxy(
  req: NextRequest,
  ctx: { params?: Promise<unknown> },
) {
  if (missingCoreConfig() !== null) {
    if (req.nextUrl.pathname === "/setup") return;
    return Response.redirect(new URL("/setup", req.nextUrl.origin));
  }

  return (authProxy as unknown as (r: NextRequest, c: typeof ctx) => unknown)(
    req,
    ctx,
  );
}

export const config = {
  // Skip Next internals and static assets; match everything else.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
