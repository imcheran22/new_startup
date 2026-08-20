import { LogOut, Ticket } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { Avatar } from "@/components/ui/avatar";
import { Badge, VerifiedBadge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Card, Container } from "@/components/ui/layout";
import { signOutAction } from "@/lib/actions/auth-actions";
import { requireUser } from "@/lib/authz";
import { prisma } from "@/lib/prisma";
import { maskPhone } from "@/lib/utils";

export const metadata: Metadata = { title: "You" };

export default async function AccountPage() {
  const user = await requireUser("/account");

  const details = await prisma.user.findUnique({
    where: { id: user.id },
    select: {
      subCommunity: true,
      nativePlace: true,
      createdAt: true,
      chapter: { select: { name: true } },
      verifiedBy: { select: { name: true } },
      profile: { select: { id: true, completeness: true, visibility: true } },
      _count: { select: { listings: true, invitesCreated: true } },
    },
  });

  const isActive = user.status === "ACTIVE";

  return (
    <Container className="flex flex-col gap-6">
      <Card className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
        <Avatar name={user.name} seed={user.id} src={user.image} size="xl" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-display text-3xl">{user.name}</h1>
            {user.communityVerified ? <VerifiedBadge /> : null}
          </div>
          <p className="mt-1 text-sm text-text-muted">
            {details?.chapter?.name ?? "No chapter set"}
            {details?.subCommunity ? ` · ${details.subCommunity}` : ""}
          </p>
          {details?.verifiedBy ? (
            <p className="mt-1 text-xs text-text-faint">
              Vouched in by {details.verifiedBy.name}
            </p>
          ) : null}
        </div>
      </Card>

      <Card>
        <h2 className="font-display text-xl">Your details</h2>
        <dl className="mt-4 grid gap-4 sm:grid-cols-2">
          {[
            ["Name", user.name ?? "—"],
            ["Email", user.email ?? "—"],
            ["Mobile", user.phone ? maskPhone(user.phone) : "Not added"],
            ["Native place", details?.nativePlace ?? "—"],
            ["Membership", user.status.toLowerCase()],
            ["Role", user.role.toLowerCase()],
          ].map(([label, value]) => (
            <div key={label}>
              <dt className="text-xs text-text-muted">{label}</dt>
              <dd className="text-sm">{value}</dd>
            </div>
          ))}
        </dl>
      </Card>

      {isActive ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <Card className="flex flex-col items-start gap-3">
            <h2 className="font-display text-xl">Matrimony profile</h2>
            {details?.profile ? (
              <>
                <div className="flex items-center gap-2">
                  <Badge
                    tone={
                      details.profile.visibility === "ACTIVE"
                        ? "positive"
                        : "neutral"
                    }
                  >
                    {details.profile.visibility.toLowerCase()}
                  </Badge>
                  <Badge>{details.profile.completeness}% complete</Badge>
                </div>
                <Link
                  href="/matrimony/me"
                  className={buttonClasses("secondary", "sm")}
                >
                  Edit profile
                </Link>
              </>
            ) : (
              <>
                <p className="text-sm text-text-muted">
                  You have not created one yet.
                </p>
                <Link href="/matrimony/me" className={buttonClasses("primary", "sm")}>
                  Create profile
                </Link>
              </>
            )}
          </Card>

          <Card className="flex flex-col items-start gap-3">
            <h2 className="font-display text-xl">Invites</h2>
            <p className="text-sm text-text-muted">
              You have created {details?._count.invitesCreated ?? 0}{" "}
              {details?._count.invitesCreated === 1 ? "invite" : "invites"}.
              Your name stays attached to everyone you bring in.
            </p>
            <Link
              href="/invite/manage"
              className={buttonClasses("secondary", "sm")}
            >
              <Ticket className="size-4" aria-hidden />
              Manage invites
            </Link>
          </Card>
        </div>
      ) : null}

      <Card className="flex flex-col items-start gap-3">
        <h2 className="font-display text-xl">Privacy</h2>
        <p className="text-sm text-text-muted">
          Your matrimony photographs are only sent to members you have matched
          with — they are never on a public URL. Your income band is hidden
          unless you choose to show it. You can pause or hide your profile at
          any time.
        </p>
        <Link href="/legal/privacy" className={buttonClasses("ghost", "sm")}>
          Read the privacy policy
        </Link>
      </Card>

      <form action={signOutAction}>
        <button className={buttonClasses("secondary", "md")}>
          <LogOut className="size-4" aria-hidden />
          Sign out
        </button>
      </form>
    </Container>
  );
}
