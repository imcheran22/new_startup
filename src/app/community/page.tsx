import { CalendarDays, MapPin, Store } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card, Container, PageHeader } from "@/components/ui/layout";
import { requireActiveMember } from "@/lib/authz";
import { formatEventDate } from "@/lib/display";
import { getCommunityStats, listUpcomingEvents } from "@/lib/queries/community";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Community" };

export default async function CommunityHubPage() {
  const viewer = await requireActiveMember("/community");

  const [stats, events, recentBusinesses] = await Promise.all([
    getCommunityStats(),
    listUpcomingEvents(viewer.id),
    prisma.business.findMany({
      where: { status: "ACTIVE" },
      orderBy: { createdAt: "desc" },
      take: 4,
      select: {
        id: true,
        name: true,
        verified: true,
        category: { select: { name: true } },
        chapter: { select: { name: true } },
      },
    }),
  ]);

  const nextEvents = events.slice(0, 3);

  return (
    <Container className="flex flex-col gap-8">
      <PageHeader
        eyebrow="Community"
        title="Businesses, events and chapters"
        description="The parts of the community that are not buying or matching."
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Members", value: stats.members },
          { label: "Businesses", value: stats.businesses },
          { label: "Upcoming events", value: stats.events },
          { label: "Chapters", value: stats.chapters.length },
        ].map((stat) => (
          <Card key={stat.label} className="text-center">
            <p className="font-display text-3xl">{stat.value}</p>
            <p className="mt-1 text-xs text-text-muted">{stat.label}</p>
          </Card>
        ))}
      </div>

      {/* ---- events ---- */}
      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-sm font-semibold tracking-tight text-text-muted uppercase">
            Coming up
          </h2>
          <ButtonLink href="/events" variant="ghost" size="sm">
            All events
          </ButtonLink>
        </div>

        {nextEvents.length === 0 ? (
          <Card className="text-sm text-text-muted">
            Nothing scheduled at the moment.
          </Card>
        ) : (
          nextEvents.map((event) => (
            <Link key={event.id} href="/events" className="block">
              <Card interactive className="flex items-start gap-4">
                <div className="grid size-12 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand">
                  <CalendarDays className="size-5" aria-hidden />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{event.title}</p>
                  <p className="text-sm text-text-muted">
                    {formatEventDate(event.startsAt)}
                  </p>
                  <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-text-faint">
                    {event.chapter ? (
                      <span className="flex items-center gap-1">
                        <MapPin className="size-3" aria-hidden />
                        {event.chapter.name}
                      </span>
                    ) : null}
                    <span>{event.goingCount} going</span>
                  </p>
                </div>
                {event.myRsvp === "GOING" ? (
                  <Badge tone="positive">You are going</Badge>
                ) : null}
              </Card>
            </Link>
          ))
        )}
      </section>

      {/* ---- directory ---- */}
      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-sm font-semibold tracking-tight text-text-muted uppercase">
            New in the directory
          </h2>
          <ButtonLink href="/directory" variant="ghost" size="sm">
            Full directory
          </ButtonLink>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {recentBusinesses.map((business) => (
            <Link key={business.id} href="/directory" className="block">
              <Card interactive className="flex items-start gap-3">
                <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-bg-subtle text-text-muted">
                  <Store className="size-4" aria-hidden />
                </div>
                <div className="min-w-0">
                  <p className="truncate font-medium">{business.name}</p>
                  <p className="text-xs text-text-muted">
                    {business.category.name}
                    {business.chapter ? ` · ${business.chapter.name}` : ""}
                  </p>
                </div>
                {business.verified ? (
                  <Badge tone="gold" className="ml-auto">
                    Verified
                  </Badge>
                ) : null}
              </Card>
            </Link>
          ))}
        </div>
      </section>

      {/* ---- chapters ---- */}
      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold tracking-tight text-text-muted uppercase">
          Chapters
        </h2>
        <div className="flex flex-wrap gap-2">
          {stats.chapters.map((chapter) => (
            <Badge key={chapter.name}>
              {chapter.name} · {chapter._count.users}
            </Badge>
          ))}
        </div>
      </section>
    </Container>
  );
}
