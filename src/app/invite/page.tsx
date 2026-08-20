import { KeyRound, ShieldCheck, UserCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { Card, Container, PageHeader } from "@/components/ui/layout";
import { getSessionUser } from "@/lib/authz";
import { publicEnv } from "@/lib/public-env";

import { InviteCodeForm } from "./invite-form";

export const metadata: Metadata = {
  title: "Join with an invite",
  robots: { index: true, follow: true },
};

const STEPS = [
  {
    icon: KeyRound,
    title: "Enter your invite code",
    body: "A member of the community gives you this. There is no way in without one.",
  },
  {
    icon: UserCheck,
    title: "The member who invited you confirms",
    body: "They are asked to say plainly that they know you. Their name stays attached to yours.",
  },
  {
    icon: ShieldCheck,
    title: "An admin approves you",
    body: "One more check before you can see other members' profiles and family details.",
  },
];

export default async function InvitePage() {
  const user = await getSessionUser();
  if (user) redirect(user.status === "ACTIVE" ? "/dashboard" : "/pending");

  return (
    <Container width="narrow" className="flex flex-col gap-8">
      <PageHeader
        eyebrow="Invite only"
        title={`Joining ${publicEnv.appName}`}
        description="There is no open signup, and that is the point. Everyone here was vouched for by someone already inside."
      />

      <Card className="p-6">
        <InviteCodeForm />
      </Card>

      <section className="flex flex-col gap-4">
        <h2 className="text-sm font-semibold tracking-tight text-text-muted uppercase">
          How it works
        </h2>
        {STEPS.map((step, index) => {
          const Icon = step.icon;
          return (
            <div key={step.title} className="flex gap-4">
              <div className="flex flex-col items-center">
                <div className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-soft text-brand">
                  <Icon className="size-4.5" aria-hidden />
                </div>
                {index < STEPS.length - 1 ? (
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
      </section>

      <p className="text-sm text-text-muted">
        Already a member?{" "}
        <Link
          href="/signin"
          className="font-medium text-brand underline underline-offset-4"
        >
          Sign in
        </Link>
      </p>
    </Container>
  );
}
