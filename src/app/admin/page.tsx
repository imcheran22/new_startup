import type { Metadata } from "next";
import Link from "next/link";

import { Card } from "@/components/ui/layout";
import { requireModerator } from "@/lib/authz";
import { formatRelativeTime } from "@/lib/display";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Admin" };

export default async function AdminOverviewPage() {
  await requireModerator();

  const [
    pendingMembers,
    activeMembers,
    pendingBusinesses,
    openReports,
    activeListings,
    matches,
    recentActivity,
  ] = await Promise.all([
    prisma.user.count({ where: { status: "PENDING" } }),
    prisma.user.count({ where: { status: "ACTIVE" } }),
    prisma.business.count({ where: { status: "PENDING" } }),
    prisma.report.count({ where: { status: "OPEN" } }),
    prisma.listing.count({ where: { status: "ACTIVE" } }),
    prisma.interest.count({ where: { status: "ACCEPTED" } }),
    prisma.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 12,
      select: {
        id: true,
        action: true,
        createdAt: true,
        actor: { select: { name: true } },
      },
    }),
  ]);

  const tiles = [
    {
      label: "Waiting for approval",
      value: pendingMembers,
      href: "/admin/pending-members",
      urgent: pendingMembers > 0,
    },
    { label: "Active members", value: activeMembers, href: "/admin/members" },
    {
      label: "Businesses to review",
      value: pendingBusinesses,
      href: "/admin/businesses",
      urgent: pendingBusinesses > 0,
    },
    {
      label: "Open reports",
      value: openReports,
      href: "/admin/reports",
      urgent: openReports > 0,
    },
    { label: "Active listings", value: activeListings, href: "/marketplace" },
    { label: "Matches made", value: matches, href: "/admin" },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {tiles.map((tile) => (
          <Link key={tile.label} href={tile.href}>
            <Card
              interactive
              className={tile.urgent ? "border-brand/30 bg-brand-soft" : ""}
            >
              <p className="font-display text-3xl">{tile.value}</p>
              <p className="mt-1 text-xs text-text-muted">{tile.label}</p>
            </Card>
          </Link>
        ))}
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold tracking-tight text-text-muted uppercase">
          Recent admin activity
        </h2>
        <Card padded={false}>
          {recentActivity.length === 0 ? (
            <p className="p-5 text-sm text-text-muted">Nothing logged yet.</p>
          ) : (
            <ul>
              {recentActivity.map((entry, index) => (
                <li
                  key={entry.id}
                  className={`flex items-center gap-3 px-5 py-3 text-sm ${
                    index > 0 ? "border-t border-line" : ""
                  }`}
                >
                  <span className="font-mono text-xs text-text-muted">
                    {entry.action}
                  </span>
                  <span className="text-text-faint">
                    {entry.actor?.name ?? "system"}
                  </span>
                  <span className="ml-auto text-xs text-text-faint">
                    {formatRelativeTime(entry.createdAt)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </section>
    </div>
  );
}
