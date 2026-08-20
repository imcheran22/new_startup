import { Clock, ShieldCheck, UserCheck } from "lucide-react";
import type { Metadata } from "next";

import { Badge } from "@/components/ui/badge";
import { Card, Container } from "@/components/ui/layout";
import { requireUser } from "@/lib/authz";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Awaiting approval" };

export default async function PendingPage() {
  const user = await requireUser("/pending");

  const vouch = await prisma.vouchRequest.findFirst({
    where: { voucheeId: user.id },
    orderBy: { createdAt: "desc" },
    select: {
      status: true,
      voucher: { select: { name: true } },
    },
  });

  const vouchConfirmed = vouch?.status === "CONFIRMED";

  const steps = [
    {
      icon: UserCheck,
      title: "You redeemed an invite",
      done: true,
      body: "Your account exists and is linked to the member who invited you.",
    },
    {
      icon: ShieldCheck,
      title: vouch
        ? `${vouch.voucher.name} confirms they know you`
        : "A member vouches for you",
      done: vouchConfirmed,
      body: vouchConfirmed
        ? "Done — they have confirmed."
        : "They have been asked. A nudge from you in person usually speeds this up.",
    },
    {
      icon: Clock,
      title: "An admin approves you",
      done: false,
      body: "The last check before you can see other members' profiles and family details.",
    },
  ];

  return (
    <Container width="narrow" className="flex flex-col gap-6">
      <Card className="p-6 sm:p-8">
        <Badge>
          <Clock className="size-3" aria-hidden />
          Awaiting approval
        </Badge>

        <h1 className="mt-4 font-display text-3xl">
          Almost there, {user.name?.split(" ")[0] ?? "friend"}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-text-muted">
          Somebody has to confirm they know you from the community before you
          can browse. That is deliberate — it is the whole reason members are
          willing to put their families and their photographs on here.
        </p>
      </Card>

      <div className="flex flex-col gap-4">
        {steps.map((step, index) => {
          const Icon = step.icon;
          return (
            <div key={step.title} className="flex gap-4">
              <div className="flex flex-col items-center">
                <div
                  className={
                    step.done
                      ? "grid size-10 shrink-0 place-items-center rounded-full bg-positive-soft text-positive"
                      : "grid size-10 shrink-0 place-items-center rounded-full bg-bg-subtle text-text-faint"
                  }
                >
                  <Icon className="size-4.5" aria-hidden />
                </div>
                {index < steps.length - 1 ? (
                  <span className="mt-1 w-px flex-1 bg-line" aria-hidden />
                ) : null}
              </div>
              <div className="pb-5">
                <p className="font-medium">{step.title}</p>
                <p className="mt-1 text-sm text-text-muted">{step.body}</p>
              </div>
            </div>
          );
        })}
      </div>

      <p className="text-sm text-text-muted">
        If it has been more than a couple of days, ask the member who invited
        you to confirm your request.
      </p>
    </Container>
  );
}
