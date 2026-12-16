import { notFound } from "next/navigation";

import { Skeleton } from "@/components/ui/skeleton";
import { isCheckInOpen } from "@/constants/event";
import { canAccessEvent } from "@/policies/event";
import { getCurrentUserService } from "@/services/auth";
import { getEventService } from "@/services/event";
import { getEventOccupancyService } from "@/services/ticket";

import EventDetails from "./_components/event-details";
import EventOccupancy from "./_components/event-occupancy";
import EventStaff from "./_components/event-staff";
import TicketTypes from "./_components/ticket-types";

interface ContentProps {
  params: PageProps<"/dashboard/events/[eventId]">["params"];
}

// One read returns the event with its ticket types, so the sections below
// render from props and need no boundaries of their own. Staff and admins see
// the event too, without the host's controls.
export default async function Content({ params }: ContentProps) {
  const { eventId } = await params;
  const [user, event, occupancy] = await Promise.all([
    getCurrentUserService(),
    getEventService(eventId),
    getEventOccupancyService(eventId),
  ]);
  if (!event) notFound();
  const canManage = canAccessEvent(user, "manage", event);
  const isLive = isCheckInOpen(event.status, event.startsAt, new Date());
  const canCheckIn = canAccessEvent(user, "checkIn", event) && isLive;

  return (
    <>
      <EventDetails event={event} canManage={canManage} canCheckIn={canCheckIn} />
      {occupancy && event.status !== "draft" && (
        <EventOccupancy occupancy={occupancy} isLive={isLive} />
      )}
      {canManage && <TicketTypes event={event} />}
      {canAccessEvent(user, "manageStaff", event) && <EventStaff event={event} />}
    </>
  );
}

export function ContentFallback() {
  return (
    <div className="flex flex-col gap-8 sm:gap-10">
      <div className="flex flex-col gap-5 rounded-2xl border bg-card p-5 sm:p-7">
        <div className="flex flex-col gap-3">
          <Skeleton className="h-6 w-28 rounded-full" />
          <Skeleton className="h-10 w-3/4" />
        </div>
        <div className="grid gap-5 border-t pt-5 sm:grid-cols-2">
          {Array.from({ length: 6 }, (_, index) => (
            <div key={index} className="flex flex-col gap-2">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-5 w-44 max-w-full" />
            </div>
          ))}
        </div>
      </div>
      <Skeleton className="h-28 rounded-2xl" />
      <div className="flex flex-col gap-4">
        <Skeleton className="h-9 w-48" />
        <Skeleton className="h-24 rounded-2xl" />
      </div>
    </div>
  );
}
