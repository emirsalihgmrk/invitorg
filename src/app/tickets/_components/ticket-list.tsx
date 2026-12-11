import { ArrowUpRightIcon, CalendarDaysIcon, MapPinIcon, TicketIcon } from "lucide-react";
import Link from "next/link";

import TicketCard from "@/components/shared/ticket-card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { isEventOver } from "@/constants/event";
import { formatEventDate, formatEventDateTime } from "@/lib/utils";
import type { TicketWithQrCode } from "@/schemas/ticket";
import { getTicketsService } from "@/services/ticket";

export default async function TicketList() {
  const tickets = await getTicketsService();

  if (tickets.length === 0) {
    return (
      <div className="flex flex-col items-center rounded-2xl border border-dashed bg-card px-6 py-14 text-center sm:py-20">
        <span className="mb-5 flex size-14 items-center justify-center rounded-full bg-secondary text-primary">
          <TicketIcon aria-hidden className="size-6" />
        </span>
        <h2 className="font-serif text-2xl font-medium">Henüz biletiniz yok.</h2>
        <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
          Aldığınız biletler burada ve e-postanızda görünür.
        </p>
        <Button size="lg" className="mt-6" nativeButton={false} render={<Link href="/" />}>
          Ana sayfaya dön
          <ArrowUpRightIcon aria-hidden data-icon="inline-end" />
        </Button>
      </div>
    );
  }

  const now = new Date();
  const groups = groupByEvent(tickets);
  const isOver = ([{ event }]: TicketWithQrCode[]) =>
    isEventOver(event.status, event.startsAt, now);
  const upcoming = groups.filter((group) => !isOver(group));
  // Most recent first, unlike upcoming events.
  const past = groups.filter(isOver).reverse();

  return (
    <div className="flex flex-col gap-12">
      {upcoming.length > 0 && (
        <section className="flex flex-col gap-10" aria-labelledby="upcoming-heading">
          <h2 id="upcoming-heading" className="sr-only">
            Yaklaşan etkinlikler
          </h2>
          {upcoming.map((group) => (
            <EventGroup key={group[0].event.slug} tickets={group} />
          ))}
        </section>
      )}
      {past.length > 0 && (
        <section className="flex flex-col gap-4" aria-labelledby="past-heading">
          <h2 id="past-heading" className="font-serif text-2xl font-medium">
            Geçmiş etkinlikler
          </h2>
          <ul className="flex flex-col divide-y border-y">
            {past.map((group) => (
              <PastEventRow key={group[0].event.slug} tickets={group} />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

export function TicketListFallback() {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-7 w-64 max-w-full" />
        <Skeleton className="h-4 w-48" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {Array.from({ length: 2 }, (_, index) => (
          <Skeleton key={index} className="h-80 w-full rounded-2xl" />
        ))}
      </div>
    </div>
  );
}

// One non-empty list per event. Tickets arrive sorted by event date, so groups
// keep that order.
function groupByEvent(tickets: TicketWithQrCode[]): TicketWithQrCode[][] {
  const groups = new Map<string, TicketWithQrCode[]>();
  for (const ticket of tickets) {
    const group = groups.get(ticket.event.slug);
    if (group) group.push(ticket);
    else groups.set(ticket.event.slug, [ticket]);
  }
  return [...groups.values()];
}

interface EventGroupProps {
  tickets: TicketWithQrCode[];
}

function EventGroup({ tickets }: EventGroupProps) {
  const { event } = tickets[0];
  return (
    <article className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <h3 className="font-serif text-2xl leading-tight font-medium wrap-break-word sm:text-3xl">
          <Link
            href={`/events/${event.slug}`}
            className="rounded-sm underline decoration-border underline-offset-4 transition-colors hover:text-primary"
          >
            {event.title}
          </Link>
        </h3>
        <ul className="flex flex-col gap-1.5 text-sm text-muted-foreground sm:flex-row sm:flex-wrap sm:gap-x-6">
          <li className="flex items-start gap-2">
            <CalendarDaysIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
            <time dateTime={event.startsAt.toISOString()}>
              {formatEventDateTime(event.startsAt)}
            </time>
          </li>
          {event.venue && (
            <li className="flex items-start gap-2">
              <MapPinIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
              <span className="wrap-break-word">{event.venue}</span>
            </li>
          )}
        </ul>
      </div>
      <ul className="grid gap-4 sm:grid-cols-2">
        {tickets.map((ticket) => (
          <li key={ticket.id}>
            <TicketCard ticket={ticket} className="h-full" />
          </li>
        ))}
      </ul>
    </article>
  );
}

interface PastEventRowProps {
  tickets: TicketWithQrCode[];
}

function PastEventRow({ tickets }: PastEventRowProps) {
  const { event } = tickets[0];
  const checkedIn = tickets.filter(({ checkedInAt }) => checkedInAt !== null).length;
  return (
    <li className="flex flex-col gap-1 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      <div className="flex min-w-0 flex-col gap-0.5">
        <Link
          href={`/events/${event.slug}`}
          className="rounded-sm font-medium wrap-break-word transition-colors hover:text-primary"
        >
          {event.title}
        </Link>
        <p className="text-sm text-muted-foreground">
          <time dateTime={event.startsAt.toISOString()}>{formatEventDate(event.startsAt)}</time>
          {event.status === "cancelled" && " · İptal edildi"}
        </p>
      </div>
      <span className="shrink-0 text-sm text-muted-foreground tabular-nums">
        {tickets.length} bilet
        {checkedIn > 0 && ` · ${checkedIn} giriş`}
      </span>
    </li>
  );
}
