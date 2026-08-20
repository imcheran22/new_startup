import { UserCheck } from "lucide-react";
import type { Metadata } from "next";

import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Card, EmptyState } from "@/components/ui/layout";
import { decideMemberAction } from "@/lib/actions/trust";
import { requireModerator } from "@/lib/authz";
import { formatRelativeTime } from "@/lib/display";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Approvals" };

export default async function PendingMembersPage() {
  await requireModerator();

  const pending = await prisma.user.findMany({
    where: { status: "PENDING" },
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      image: true,
      createdAt: true,
      subCommunity: true,
      nativePlace: true,
      chapter: { select: { name: true } },
      inviteRedemption: {
        select: {
          inviteCode: {
            select: { code: true, createdBy: { select: { name: true } } },
          },
        },
      },
      vouchesReceived: {
        select: {
          status: true,
          relationshipNote: true,
          respondedAt: true,
          voucher: { select: { id: true, name: true } },
        },
      },
    },
  });

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="font-display text-xl">
          {pending.length === 0
            ? "Nobody waiting"
            : `${pending.length} waiting for approval`}
        </h2>
        <p className="mt-1 text-sm text-text-muted">
          Approving someone lets them see other members&rsquo; profiles, family
          details and photographs. Check the vouch before you do.
        </p>
      </div>

      {pending.length === 0 ? (
        <EmptyState
          icon={<UserCheck className="size-5" />}
          title="The queue is empty"
          description="New members appear here after they redeem an invite."
        />
      ) : (
        pending.map((person) => {
          const vouch = person.vouchesReceived[0];
          const confirmed = vouch?.status === "CONFIRMED";

          return (
            <Card key={person.id} className="flex flex-col gap-4">
              <div className="flex items-start gap-3">
                <Avatar
                  name={person.name}
                  seed={person.id}
                  src={person.image}
                  size="lg"
                />
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{person.name}</p>
                  <p className="truncate text-sm text-text-muted">
                    {person.email ?? person.phone ?? "No contact on file"}
                  </p>
                  <p className="mt-1 text-xs text-text-faint">
                    Applied {formatRelativeTime(person.createdAt)}
                    {person.chapter ? ` · ${person.chapter.name}` : ""}
                    {person.subCommunity ? ` · ${person.subCommunity}` : ""}
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-line bg-bg-subtle p-3.5 text-sm">
                {vouch ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={confirmed ? "positive" : "neutral"}>
                      {confirmed ? "Vouch confirmed" : "Vouch pending"}
                    </Badge>
                    <span className="text-text-muted">
                      by <span className="text-text">{vouch.voucher.name}</span>
                      {vouch.relationshipNote
                        ? ` — “${vouch.relationshipNote}”`
                        : ""}
                    </span>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="critical">No vouch</Badge>
                    <span className="text-text-muted">
                      Self-registered. Approve only if you know them yourself.
                    </span>
                  </div>
                )}

                {person.inviteRedemption ? (
                  <p className="mt-2 text-xs text-text-faint">
                    Invite {person.inviteRedemption.inviteCode.code} from{" "}
                    {person.inviteRedemption.inviteCode.createdBy.name}
                  </p>
                ) : null}
              </div>

              <div className="flex flex-wrap gap-2">
                <form action={decideMemberAction}>
                  <input type="hidden" name="userId" value={person.id} />
                  <input type="hidden" name="decision" value="approve" />
                  <button className={buttonClasses("primary", "md")}>
                    Approve
                  </button>
                </form>
                <form action={decideMemberAction}>
                  <input type="hidden" name="userId" value={person.id} />
                  <input type="hidden" name="decision" value="reject" />
                  <button className={buttonClasses("secondary", "md")}>
                    Reject
                  </button>
                </form>
              </div>
            </Card>
          );
        })
      )}
    </div>
  );
}
