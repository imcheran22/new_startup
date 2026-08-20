import { ShieldAlert } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Input } from "@/components/ui/form";
import { Card, EmptyState } from "@/components/ui/layout";
import { resolveReportAction } from "@/lib/actions/reports";
import { requireModerator } from "@/lib/authz";
import { formatRelativeTime } from "@/lib/display";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Reports" };

const REASON_LABELS: Record<string, string> = {
  FAKE_PROFILE: "Fake profile",
  HARASSMENT: "Harassment",
  SPAM: "Spam",
  SCAM: "Scam",
  INAPPROPRIATE_CONTENT: "Inappropriate content",
  WRONG_INFORMATION: "Wrong information",
  OTHER: "Other",
};

/** Where a moderator goes to look at the thing that was reported. */
function targetHref(type: string, id: string): string | null {
  switch (type) {
    case "PROFILE":
      return `/matrimony/${id}`;
    case "LISTING":
      return `/marketplace/${id}`;
    case "USER":
      return `/marketplace/seller/${id}`;
    case "BUSINESS":
      return "/directory";
    default:
      return null;
  }
}

export default async function AdminReportsPage() {
  await requireModerator();

  const reports = await prisma.report.findMany({
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    take: 100,
    select: {
      id: true,
      targetType: true,
      targetId: true,
      reason: true,
      details: true,
      status: true,
      resolutionNote: true,
      createdAt: true,
      reporter: { select: { id: true, name: true } },
      handledBy: { select: { name: true } },
    },
  });

  const open = reports.filter((r) => r.status === "OPEN" || r.status === "REVIEWING");
  const closed = reports.filter((r) => r.status !== "OPEN" && r.status !== "REVIEWING");

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-3">
        <div>
          <h2 className="font-display text-xl">Open reports ({open.length})</h2>
          <p className="mt-1 text-sm text-text-muted">
            A report is one member&rsquo;s opinion. Look at the thing itself
            before acting, and write down why.
          </p>
        </div>

        {open.length === 0 ? (
          <EmptyState
            icon={<ShieldAlert className="size-5" />}
            title="Nothing reported"
            description="Members can report profiles, listings and businesses from anywhere in the app."
          />
        ) : (
          open.map((report) => {
            const href = targetHref(report.targetType, report.targetId);

            return (
              <Card key={report.id} className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="critical">
                    {REASON_LABELS[report.reason] ?? report.reason}
                  </Badge>
                  <Badge>{report.targetType.toLowerCase()}</Badge>
                  {report.status === "REVIEWING" ? (
                    <Badge tone="brand">Being reviewed</Badge>
                  ) : null}
                  <span className="text-xs text-text-faint">
                    reported by {report.reporter.name}{" "}
                    {formatRelativeTime(report.createdAt)}
                  </span>
                </div>

                {report.details ? (
                  <p className="rounded-xl border border-line bg-bg-subtle px-4 py-3 text-sm text-text-muted">
                    {report.details}
                  </p>
                ) : null}

                {href ? (
                  <Link
                    href={href}
                    className={buttonClasses("secondary", "sm", "self-start")}
                  >
                    Look at it
                  </Link>
                ) : null}

                <form
                  action={resolveReportAction}
                  className="flex flex-col gap-2 border-t border-line pt-3 sm:flex-row sm:items-center"
                >
                  <input type="hidden" name="reportId" value={report.id} />
                  <Input
                    name="note"
                    maxLength={500}
                    placeholder="What did you decide, and why?"
                    className="flex-1"
                  />
                  <div className="flex gap-2">
                    <button
                      name="decision"
                      value="actioned"
                      className={buttonClasses("primary", "sm")}
                    >
                      Actioned
                    </button>
                    <button
                      name="decision"
                      value="dismissed"
                      className={buttonClasses("secondary", "sm")}
                    >
                      Dismiss
                    </button>
                  </div>
                </form>
              </Card>
            );
          })
        )}
      </section>

      {closed.length > 0 ? (
        <section className="flex flex-col gap-3">
          <h2 className="text-sm font-semibold tracking-tight text-text-muted uppercase">
            Closed
          </h2>
          {closed.map((report) => (
            <Card key={report.id} className="flex flex-col gap-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge
                  tone={report.status === "ACTIONED" ? "positive" : "neutral"}
                >
                  {report.status.toLowerCase()}
                </Badge>
                <span className="text-sm">
                  {REASON_LABELS[report.reason] ?? report.reason}
                </span>
                <span className="ml-auto text-xs text-text-faint">
                  {report.handledBy?.name ?? "—"} ·{" "}
                  {formatRelativeTime(report.createdAt)}
                </span>
              </div>
              {report.resolutionNote ? (
                <p className="text-sm text-text-muted">
                  {report.resolutionNote}
                </p>
              ) : null}
            </Card>
          ))}
        </section>
      ) : null}
    </div>
  );
}
