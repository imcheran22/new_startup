import type { MemberStatus, Role } from "@/generated/prisma/enums";
import type { DefaultSession } from "next-auth";

/**
 * Community-specific claims carried on the session and the JWT.
 *
 * The same shapes are augmented in several modules on purpose: Auth.js v5
 * surfaces them through `next-auth`, `next-auth/jwt` and the underlying
 * `@auth/core/*` modules, and different callbacks are typed against
 * different ones.
 */
declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: Role;
      status: MemberStatus;
      communityVerified: boolean;
      phone: string | null;
    } & DefaultSession["user"];
  }

  interface User {
    role?: Role;
    status?: MemberStatus;
    communityVerified?: boolean;
    phone?: string | null;
  }
}

declare module "@auth/core/adapters" {
  interface AdapterUser {
    role?: Role;
    status?: MemberStatus;
    communityVerified?: boolean;
    phone?: string | null;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    role?: Role;
    status?: MemberStatus;
    communityVerified?: boolean;
    phone?: string | null;
    /** Epoch ms of the last database refresh of the claims above. */
    refreshedAt?: number;
  }
}

declare module "@auth/core/jwt" {
  interface JWT {
    role?: Role;
    status?: MemberStatus;
    communityVerified?: boolean;
    phone?: string | null;
    /** Epoch ms of the last database refresh of the claims above. */
    refreshedAt?: number;
  }
}

export {};
