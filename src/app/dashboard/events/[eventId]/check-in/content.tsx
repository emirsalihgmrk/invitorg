import { ArrowLeftIcon, CalendarDaysIcon, UsersIcon } from "lucide-react";
import Link from "next/link";
import { forbidden, notFound } from "next/navigation";

import AutoRefresh from "@/components/shared/auto-refresh";
import { Skeleton } from "@/components/ui/skeleton";
import { isCheckInOpen } from "@/constants/event";
import { formatEventDateTime } from "@/lib/utils";
import { canAccessEvent } from "@/policies/event";
import { getCurrentUserService } from "@/services/auth";
import { getEventService } from "@/services/event";
import { getEventOccupancyService } from "@/services/ticket";

import CheckInScanner from "./_components/check-in-scanner";

interface ContentProps {
  params: PageProps<"/dashboard/events/[eventId]/check-in">["params"];
}

export default async function Content({ params }: ContentProps) {
  const { eventId } = await params;
  const [user, event, occupancy] = await Promise.all([
    getCurrentUserService(),
    getEventService(eventId),
    getEventOccupancyService(eventId),
  ]);
  if (!event) notFound();
  if (!canAccessEvent(user, "checkIn", event)) forbidden();
  const isOpen = isCheckInOpen(event.status, event.startsAt, new Date());

  return (
    <>
      <div className="flex flex-col gap-3">
        <Link
          href={`/dashboard/events/${event.id}`}
          className="inline-flex w-fit items-center gap-2 rounded-sm text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeftIcon aria-hidden className="size-4" />
          Etkinliğe dön
        </Link>
        <div className="flex flex-col gap-1">
          <p className="text-xs font-semibold tracking-[0.2em] text-primary uppercase">Giriş</p>
          <h1 className="font-serif text-3xl leading-tight font-medium tracking-tight wrap-break-word">
            {event.title}
          </h1>
          <p className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
            <CalendarDaysIcon aria-hidden className="size-4 shrink-0" />
            {formatEventDateTime(event.startsAt)}
          </p>
        </div>
      </div>
      {occupancy && (
        <p className="flex items-center justify-between gap-3 rounded-xl border bg-card px-4 py-3 text-sm">
          <span className="inline-flex items-center gap-2 text-muted-foreground">
            <UsersIcon aria-hidden className="size-4" />
            Giriş yapan
          </span>
          <span>
            <span className="font-serif text-xl font-medium">{occupancy.checkedIn}</span>
            <span className="text-muted-foreground"> / {occupancy.sold} bilet</span>
          </span>
        </p>
      )}
      {isOpen ? (
        <>
          <CheckInScanner eventId={event.id} />
          {/* Other staff scan at the same door. */}
          <AutoRefresh intervalMs={15_000} />
        </>
      ) : (
        <p className="rounded-lg bg-muted/70 px-4 py-3 text-sm leading-relaxed text-muted-foreground">
          {event.status === "draft"
            ? "Giriş, etkinlik yayınlandığında açılır."
            : "Bu etkinlikte giriş kapandı."}
        </p>
      )}
    </>
  );
}

export function ContentFallback() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-9 w-3/4" />
        <Skeleton className="h-4 w-44" />
      </div>
      <Skeleton className="aspect-square w-full rounded-2xl" />
      <Skeleton className="h-11 w-full" />
    </div>
  );
}
