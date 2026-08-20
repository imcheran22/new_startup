import type { NextAuthConfig } from "next-auth";

/**
 * Edge-safe half of the auth configuration.
 *
 * `middleware.ts` runs on the Edge runtime, where Prisma cannot run. Anything
 * that touches the database lives in `auth.ts` instead. This file holds only
 * what the middleware needs to decode a JWT and decide whether to redirect.
 */

/** Routes reachable without a session. Everything else requires sign-in. */
const PUBLIC_PREFIXES = [
  "/",
  "/signin",
  "/invite",
  "/legal",
  "/api/auth",
] as const;

export function isPublicPath(pathname: string): boolean {
  if (pathname === "/") return true;
  return PUBLIC_PREFIXES.some(
    (prefix) => prefix !== "/" && pathname.startsWith(prefix),
  );
}

export const authConfig = {
  session: { strategy: "jwt" },
  // Trust the deployment's own host header. On Vercel this is auto-detected
  // from the VERCEL env var, but setting it explicitly means the app also
  // works on a custom domain, a preview alias, or anywhere else the request
  // arrives on a host Auth.js has not been told about — without it those
  // surface as an `UntrustedHost` configuration error at the callback.
  trustHost: true,
  pages: {
    signIn: "/signin",
    error: "/signin",
  },
  callbacks: {
    /**
     * Pure token -> session mapping. No database access, so this is safe to
     * run in middleware as well as in server components.
     */
    session({ session, token }) {
      if (session.user) {
        session.user.id = token.sub ?? "";
        session.user.role = token.role ?? "MEMBER";
        session.user.status = token.status ?? "PENDING";
        session.user.communityVerified = token.communityVerified ?? false;
        session.user.phone = token.phone ?? null;
      }
      return session;
    },
  },
  providers: [],
} satisfies NextAuthConfig;

export default authConfig;
