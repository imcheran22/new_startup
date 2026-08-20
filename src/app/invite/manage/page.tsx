import { Plus, Ticket } from "lucide-react";
import type { Metadata } from "next";

import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { Card, Container, EmptyState, PageHeader } from "@/components/ui/layout";
import {
  createInviteCodeAction,
  revokeInviteCodeAction,
} from "@/lib/actions/trust";
import { requireActiveMember } from "@/lib/authz";
import { formatRelativeTime } from "@/lib/display";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Your invites" };

export default async function ManageInvitesPage() {
  const viewer = await requireActiveMember("/invite/manage");

  const invites = await prisma.inviteCode.findMany({
    where: { createdById: viewer.id },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      code: true,
      note: true,
      maxUses: true,
      usedCount: true,
      expiresAt: true,
      revokedAt: true,
      createdAt: true,
      redemptions: {
        select: {
          user: { select: { id: true, name: true, status: true } },
        },
      },
    },
  });

  return (
    <Container className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Trust"
        title="Your invites"
        description="Each code lets one person in. Your name stays attached to whoever you invite, so only invite people you actually know."
      />

      <Card>
        <form
          action={createInviteCodeAction}
          className="flex flex-col gap-4 sm:flex-row sm:items-end"
        >
          <div className="flex-1">
            <Field
              label="Who is this for?"
              htmlFor="note"
              hint="Just a reminder for you — the person invited never sees it."
            >
              <Input
                id="note"
                name="note"
                maxLength={120}
                placeholder="Cousin Meena, Coimbatore"
              />
            </Field>
          </div>
          <button className={buttonClasses("primary", "md")}>
            <Plus className="size-4" aria-hidden />
            Create invite
          </button>
        </form>
      </Card>

      {invites.length === 0 ? (
        <EmptyState
          icon={<Ticket className="size-5" />}
          title="No invites yet"
          description="Create one above and share the code with the person you are inviting."
        />
      ) : (
        <div className="flex flex-col gap-3">
          {invites.map((invite) => {
            const used = invite.usedCount >= invite.maxUses;
            const expired = invite.expiresAt && invite.expiresAt < new Date();
            const dead = used || expired || invite.revokedAt;
            const redeemedBy = invite.redemptions[0]?.user;

            return (
              <Card
                key={invite.id}
                className="flex flex-col gap-3 sm:flex-row sm:items-center"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-mono text-lg tracking-[0.2em]">
                    {invite.code}
                  </p>
                  <p className="mt-0.5 text-xs text-text-muted">
                    {invite.note ? `${invite.note} · ` : ""}
                    Created {formatRelativeTime(invite.createdAt)}
                  </p>
                  {redeemedBy ? (
                    <p className="mt-1 text-xs text-text-faint">
                      Used by {redeemedBy.name} ·{" "}
                      {redeemedBy.status.toLowerCase()}
                    </p>
                  ) : null}
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {invite.revokedAt ? (
                    <Badge tone="critical">Revoked</Badge>
                  ) : used ? (
                    <Badge tone="positive">Used</Badge>
                  ) : expired ? (
                    <Badge>Expired</Badge>
                  ) : (
                    <Badge tone="brand">Ready to share</Badge>
                  )}

                  {!dead ? (
                    <form action={revokeInviteCodeAction}>
                      <input type="hidden" name="inviteId" value={invite.id} />
                      <button className={buttonClasses("ghost", "sm")}>
                        Revoke
                      </button>
                    </form>
                  ) : null}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </Container>
  );
}
