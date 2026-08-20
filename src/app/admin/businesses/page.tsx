import { Store } from "lucide-react";
import type { Metadata } from "next";

import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Card, EmptyState } from "@/components/ui/layout";
import { decideBusinessAction } from "@/lib/actions/trust";
import { requireModerator } from "@/lib/authz";
import { formatRelativeTime } from "@/lib/display";
import { prisma } from "@/lib/prisma";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Businesses" };

export default async function AdminBusinessesPage() {
  await requireModerator();

  const businesses = await prisma.business.findMany({
    where: { status: { in: ["PENDING", "ACTIVE"] } },
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    select: {
      id: true,
      name: true,
      description: true,
      phone: true,
      website: true,
      status: true,
      verified: true,
      createdAt: true,
      category: { select: { name: true } },
      chapter: { select: { name: true } },
      owner: { select: { id: true, name: true } },
    },
  });

  const pending = businesses.filter((b) => b.status === "PENDING");
  const live = businesses.filter((b) => b.status === "ACTIVE");

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-3">
        <h2 className="font-display text-xl">
          Waiting for review ({pending.length})
        </h2>

        {pending.length === 0 ? (
          <EmptyState
            icon={<Store className="size-5" />}
            title="Nothing to review"
            description="Businesses submitted by members land here first."
          />
        ) : (
          pending.map((business) => (
            <Card key={business.id} className="flex flex-col gap-3">
              <div>
                <p className="font-medium">{business.name}</p>
                <p className="text-xs text-text-muted">
                  {business.category.name}
                  {business.chapter ? ` · ${business.chapter.name}` : ""} ·
                  submitted by {business.owner.name}{" "}
                  {formatRelativeTime(business.createdAt)}
                </p>
              </div>

              {business.description ? (
                <p className="text-sm text-text-muted">{business.description}</p>
              ) : null}

              <p className="text-xs text-text-faint">
                {business.phone ?? "no phone"} · {business.website ?? "no site"}
              </p>

              <div className="flex flex-wrap gap-2">
                <form action={decideBusinessAction}>
                  <input type="hidden" name="businessId" value={business.id} />
                  <input type="hidden" name="decision" value="verify" />
                  <button className={buttonClasses("primary", "sm")}>
                    Publish and verify
                  </button>
                </form>
                <form action={decideBusinessAction}>
                  <input type="hidden" name="businessId" value={business.id} />
                  <input type="hidden" name="decision" value="publish" />
                  <button className={buttonClasses("secondary", "sm")}>
                    Publish without verifying
                  </button>
                </form>
                <form action={decideBusinessAction}>
                  <input type="hidden" name="businessId" value={business.id} />
                  <input type="hidden" name="decision" value="reject" />
                  <button className={buttonClasses("ghost", "sm")}>Reject</button>
                </form>
              </div>
            </Card>
          ))
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold tracking-tight text-text-muted uppercase">
          Published ({live.length})
        </h2>
        <Card padded={false}>
          <ul>
            {live.map((business, index) => (
              <li
                key={business.id}
                className={cn(
                  "flex items-center gap-3 px-4 py-3",
                  index > 0 && "border-t border-line",
                )}
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{business.name}</p>
                  <p className="truncate text-xs text-text-muted">
                    {business.category.name} · {business.owner.name}
                  </p>
                </div>
                {business.verified ? (
                  <Badge tone="gold">Verified</Badge>
                ) : (
                  <form action={decideBusinessAction}>
                    <input type="hidden" name="businessId" value={business.id} />
                    <input type="hidden" name="decision" value="verify" />
                    <button className={buttonClasses("ghost", "sm")}>
                      Verify
                    </button>
                  </form>
                )}
              </li>
            ))}
          </ul>
        </Card>
      </section>
    </div>
  );
}
