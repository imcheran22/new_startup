import { CalendarDays, MapPin, Users } from "lucide-react";
import type { Metadata } from "next";

import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Card, Container, EmptyState, PageHeader } from "@/components/ui/layout";
import { rsvpAction } from "@/lib/actions/community";
import { requireActiveMember } from "@/lib/authz";
import { formatEventDate } from "@/lib/display";
import { getDirectoryFilterOptions, listUpcomingEvents } from "@/lib/queries/community";

import { ChapterFilter } from "./chapter-filter";

export const metadata: Metadata = { title: "Events" };

type SearchParams = Record<string, string | string[] | undefined>;

function one(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function EventsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const viewer = await requireActiveMember("/events");
  const params = await searchParams;
  const chapterId = one(params.chapter);

  const [events, options] = await Promise.all([
    listUpcomingEvents(viewer.id, chapterId),
    getDirectoryFilterOptions(),
  ]);

  return (
    <Container className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Community"
        title="Events"
        description="Get-togethers, meets and chapter gatherings. Let people know if you are coming."
      />

      <ChapterFilter chapters={options.chapters} />

      {events.length === 0 ? (
        <EmptyState
          icon={<CalendarDays className="size-5" />}
          title="Nothing coming up"
          description="There are no published events for this filter yet."
        />
      ) : (
        <div className="flex flex-col gap-4">
          {events.map((event) => (
            <Card key={event.id} className="flex flex-col gap-4">
              <div className="flex items-start gap-4">
                <div className="grid size-14 shrink-0 place-items-center rounded-2xl bg-brand-soft text-brand">
                  <CalendarDays className="size-6" aria-hidden />
                </div>

                <div className="min-w-0 flex-1">
                  <h2 className="font-display text-xl leading-tight">
                    {event.title}
                  </h2>
                  <p className="mt-1 text-sm font-medium text-brand">
                    {formatEventDate(event.startsAt)}
                  </p>
                  <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-text-faint">
                    {event.locationText ? (
                      <span className="flex items-center gap-1">
                        <MapPin className="size-3" aria-hidden />
                        {event.locationText}
                      </span>
                    ) : null}
                    <span className="flex items-center gap-1">
                      <Users className="size-3" aria-hidden />
                      {event.goingCount} going
                      {event.capacity ? ` of ${event.capacity}` : ""}
                    </span>
                    {event.chapter ? <span>{event.chapter.name}</span> : null}
                  </p>
                </div>

                {event.myRsvp ? (
                  <Badge
                    tone={event.myRsvp === "GOING" ? "positive" : "neutral"}
                  >
                    {event.myRsvp === "GOING"
                      ? "Going"
                      : event.myRsvp === "MAYBE"
                        ? "Maybe"
                        : "Not going"}
                  </Badge>
                ) : null}
              </div>

              <p className="text-sm leading-relaxed text-text-muted">
                {event.description}
              </p>

              <div className="flex flex-wrap gap-2 border-t border-line pt-4">
                {(
                  [
                    ["GOING", "I am going"],
                    ["MAYBE", "Maybe"],
                    ["NOT_GOING", "Cannot make it"],
                  ] as const
                ).map(([status, label]) => (
                  <form key={status} action={rsvpAction}>
                    <input type="hidden" name="eventId" value={event.id} />
                    <input type="hidden" name="status" value={status} />
                    <button
                      className={buttonClasses(
                        event.myRsvp === status ? "primary" : "secondary",
                        "sm",
                      )}
                    >
                      {label}
                    </button>
                  </form>
                ))}
              </div>
            </Card>
          ))}
        </div>
      )}
    </Container>
  );
}
