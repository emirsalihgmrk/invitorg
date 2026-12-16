import {
  CalendarDaysIcon,
  ChevronRightIcon,
  Clock3Icon,
  LockKeyholeIcon,
  IdCardIcon,
  MapPinIcon,
  PlusIcon,
} from "lucide-react";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatEventDate, formatEventTime } from "@/lib/utils";
import type { EventListItem } from "@/schemas/event";
import { getCurrentUserService } from "@/services/auth";
import { getEventsService } from "@/services/event";

import EventStatusBadge from "./event-status-badge";

export default async function EventList() {
  const [user, events] = await Promise.all([getCurrentUserService(), getEventsService()]);

  if (events.length === 0) {
    return (
      <div className="flex flex-col items-center rounded-2xl border border-dashed bg-card px-6 py-14 text-center sm:py-20">
        <span className="mb-5 flex size-14 items-center justify-center rounded-full bg-secondary text-primary">
          <CalendarDaysIcon aria-hidden className="size-6" />
        </span>
        <h3 className="font-serif text-2xl font-medium">Henüz bir etkinliğiniz yok.</h3>
        <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
          Güzel bir buluşma için ilk adımı atın. Etkinliğinizi oluşturup davetinizi paylaşmaya
          başlayın.
        </p>
        <Button
          size="lg"
          className="mt-6"
          nativeButton={false}
          render={<Link href="/dashboard/events/new" />}
        >
          <PlusIcon aria-hidden data-icon="inline-start" />
          İlk etkinliğini oluştur
        </Button>
      </div>
    );
  }

  return (
    <ul className="flex flex-col gap-3">
      {events.map((event) => (
        <li key={event.id}>
          <EventRow event={event} isStaff={event.hostId !== user?.id} />
        </li>
      ))}
    </ul>
  );
}

export function EventListFallback() {
  return (
    <div className="flex flex-col gap-3">
      {Array.from({ length: 3 }, (_, index) => (
        <div
          key={index}
          className="flex flex-col gap-4 rounded-xl border bg-card px-5 py-5 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex flex-col gap-3">
            <Skeleton className="h-5 w-64 max-w-full" />
            <Skeleton className="h-4 w-72 max-w-full" />
          </div>
          <div className="flex items-center gap-4">
            <Skeleton className="h-6 w-24 rounded-full" />
            <Skeleton className="h-4 w-14" />
          </div>
        </div>
      ))}
    </div>
  );
}

interface EventRowProps {
  event: EventListItem;
  // The list also holds events the user only works at.
  isStaff: boolean;
}

function EventRow({ event, isStaff }: EventRowProps) {
  return (
    <Link
      href={`/dashboard/events/${event.id}`}
      className="group flex flex-col gap-4 rounded-xl border border-border/80 bg-card px-4 py-5 transition-colors hover:border-primary/35 sm:px-6 md:flex-row md:items-center md:justify-between"
    >
      <div className="flex min-w-0 flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="leading-snug font-semibold wrap-break-word group-hover:text-primary sm:text-lg">
            {event.title}
          </h3>
          {event.isPrivate && (
            <Badge variant="secondary">
              <LockKeyholeIcon aria-hidden />
              Özel
            </Badge>
          )}
          {isStaff && (
            <Badge variant="outline">
              <IdCardIcon aria-hidden />
              Görevli
            </Badge>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <CalendarDaysIcon aria-hidden className="size-4 shrink-0" />
            {formatEventDate(event.startsAt)}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Clock3Icon aria-hidden className="size-4 shrink-0" />
            {formatEventTime(event.startsAt)}
          </span>
          {event.venue && (
            <span className="inline-flex min-w-0 items-center gap-1.5">
              <MapPinIcon aria-hidden className="size-4 shrink-0" />
              <span className="wrap-break-word">{event.venue}</span>
            </span>
          )}
        </div>
      </div>
      <div className="flex shrink-0 items-center justify-between gap-4 md:justify-end">
        <EventStatusBadge status={event.status} />
        <span className="text-sm whitespace-nowrap text-muted-foreground">
          {event.capacity} kişi
        </span>
        <ChevronRightIcon
          aria-hidden
          className="hidden size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 md:block"
        />
      </div>
    </Link>
  );
}
