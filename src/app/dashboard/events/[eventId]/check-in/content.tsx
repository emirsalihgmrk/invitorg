import { ArrowLeftIcon, CalendarDaysIcon } from "lucide-react";
import Link from "next/link";
import { forbidden, notFound } from "next/navigation";

import { Skeleton } from "@/components/ui/skeleton";
import { isCheckInOpen } from "@/constants/event";
import { formatEventDateTime } from "@/lib/utils";
import { canAccessEvent } from "@/policies/event";
import { getCurrentUserService } from "@/services/auth";
import { getEventService } from "@/services/event";

import CheckInScanner from "./_components/check-in-scanner";

interface ContentProps {
  params: PageProps<"/dashboard/events/[eventId]/check-in">["params"];
}

export default async function Content({ params }: ContentProps) {
  const { eventId } = await params;
  const [user, event] = await Promise.all([getCurrentUserService(), getEventService(eventId)]);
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
      {isOpen ? (
        <CheckInScanner eventId={event.id} />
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
