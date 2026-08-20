import NextAuth from "next-auth";

import authConfig, { isPublicPath } from "@/lib/auth.config";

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

export default auth((req) => {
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

export const config = {
  // Skip Next internals and static assets; match everything else.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
