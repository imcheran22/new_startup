import type { Metadata } from "next";

import { Avatar } from "@/components/ui/avatar";
import { Badge, VerifiedBadge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/layout";
import { setMemberSuspensionAction } from "@/lib/actions/trust";
import { requireModerator } from "@/lib/authz";
import { formatRelativeTime } from "@/lib/display";
import { prisma } from "@/lib/prisma";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Members" };

const STATUS_TONE = {
  ACTIVE: "positive",
  PENDING: "neutral",
  SUSPENDED: "critical",
  REJECTED: "critical",
} as const;

export default async function AdminMembersPage() {
  await requireModerator();

  const members = await prisma.user.findMany({
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    take: 200,
    select: {
      id: true,
      name: true,
      email: true,
      image: true,
      role: true,
      status: true,
      communityVerified: true,
      lastActiveAt: true,
      chapter: { select: { name: true } },
    },
  });

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="font-display text-xl">Members ({members.length})</h2>
        <p className="mt-1 text-sm text-text-muted">
          Suspending an account takes effect within five minutes, because role
          and status are cached in the session token for that long.
        </p>
      </div>

      <Card padded={false}>
        <ul>
          {members.map((member, index) => (
            <li
              key={member.id}
              className={cn(
                "flex flex-wrap items-center gap-3 px-4 py-3",
                index > 0 && "border-t border-line",
              )}
            >
              <Avatar
                name={member.name}
                seed={member.id}
                src={member.image}
                size="sm"
              />

              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1.5">
                  <span className="truncate text-sm font-medium">
                    {member.name}
                  </span>
                  {member.communityVerified ? (
                    <VerifiedBadge showLabel={false} />
                  ) : null}
                </p>
                <p className="truncate text-xs text-text-muted">
                  {member.email ?? "—"}
                  {member.chapter ? ` · ${member.chapter.name}` : ""}
                </p>
              </div>

              <div className="flex items-center gap-2">
                {member.role !== "MEMBER" ? (
                  <Badge tone="brand">{member.role.toLowerCase()}</Badge>
                ) : null}
                <Badge tone={STATUS_TONE[member.status]}>
                  {member.status.toLowerCase()}
                </Badge>
                <span className="hidden text-xs text-text-faint sm:inline">
                  {formatRelativeTime(member.lastActiveAt)}
                </span>

                {member.status === "ACTIVE" || member.status === "SUSPENDED" ? (
                  <form action={setMemberSuspensionAction}>
                    <input type="hidden" name="userId" value={member.id} />
                    <input
                      type="hidden"
                      name="suspend"
                      value={member.status === "ACTIVE" ? "true" : "false"}
                    />
                    <button className={buttonClasses("ghost", "sm")}>
                      {member.status === "ACTIVE" ? "Suspend" : "Reinstate"}
                    </button>
                  </form>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
