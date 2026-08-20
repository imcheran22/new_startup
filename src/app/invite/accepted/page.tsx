import { CheckCircle2 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { buttonClasses } from "@/components/ui/button";
import { Card, Container } from "@/components/ui/layout";
import { googleConfigured } from "@/lib/auth";
import { INVITE_COOKIE } from "@/lib/invites";

export const metadata: Metadata = { title: "Invite accepted" };

/**
 * Between validating the code and signing in. The code is already parked in a
 * short-lived cookie; signing in with Google is what turns it into an account.
 */
export default async function InviteAcceptedPage() {
  const jar = await cookies();
  if (!jar.get(INVITE_COOKIE)) redirect("/invite");

  return (
    <Container width="narrow">
      <Card className="flex flex-col items-start gap-4 p-6 sm:p-8">
        <CheckCircle2 className="size-10 text-positive" aria-hidden />

        <div>
          <h1 className="font-display text-3xl">Your code is good</h1>
          <p className="mt-2 text-sm text-text-muted">
            Now sign in so we know who you are. Your account starts in the
            waiting room — the member who invited you confirms they know you,
            then an admin lets you in.
          </p>
        </div>

        {googleConfigured ? (
          <Link
            href="/signin?callbackUrl=%2Fpending"
            className={buttonClasses("primary", "lg", "w-full")}
          >
            Continue with Google
          </Link>
        ) : (
          <p className="rounded-xl border border-line bg-bg-subtle px-4 py-3 text-sm text-text-muted">
            Sign-in is not configured on this server yet, so the invite cannot
            be completed. Ask an admin to finish setting up Google sign-in.
          </p>
        )}

        <p className="text-xs text-text-faint">
          Your invite code stays valid for fifteen minutes.
        </p>
      </Card>
    </Container>
  );
}
