import { notFound } from "next/navigation";
import { Suspense } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { getCurrentUserService } from "@/services/auth";
import { getEventBySlugService } from "@/services/event";
import { getTicketAvailabilityService } from "@/services/order";

import EventHero from "./_components/event-hero";
import EventNotice from "./_components/event-notice";
import RefundPolicy from "./_components/refund-policy";
import TicketList, { TicketListFallback } from "./_components/ticket-list";

interface ContentProps {
  params: PageProps<"/events/[eventSlug]">["params"];
}

// One read returns the event with its ticket types, so the sections below
// render from props; only the seat availability loads on its own.
export default async function Content({ params }: ContentProps) {
  const { eventSlug } = await params;
  // Started alongside the event read; TicketList's call then hits React.cache.
  void getTicketAvailabilityService(eventSlug);
  const [user, event] = await Promise.all([
    getCurrentUserService(),
    getEventBySlugService(eventSlug),
  ]);
  if (!event) notFound();

  return (
    <>
      <EventNotice event={event} isHost={event.hostId === user?.id} />
      <div className="grid items-start gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:gap-12">
        <EventHero event={event} />
        <Suspense fallback={<TicketListFallback />}>
          <TicketList event={event} isSignedIn={user !== null} />
        </Suspense>
      </div>
      {event.refundPolicy && <RefundPolicy refundPolicy={event.refundPolicy} />}
    </>
  );
}

export function ContentFallback() {
  return (
    <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:gap-12">
      <div className="flex flex-col gap-6">
        <Skeleton className="h-4 w-48" />
        <Skeleton className="h-24 w-full max-w-2xl" />
        <Skeleton className="h-6 w-72 max-w-full" />
        <Skeleton className="h-28 w-full" />
      </div>
      <TicketListFallback />
    </div>
  );
}
