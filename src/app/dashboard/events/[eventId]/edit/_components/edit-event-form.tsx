import { forbidden, notFound, redirect } from "next/navigation";

import { Skeleton } from "@/components/ui/skeleton";
import { isEventEditable } from "@/constants/event";
import { canAccessEvent } from "@/policies/event";
import { getCurrentUserService } from "@/services/auth";
import { getEventService } from "@/services/event";

import EventForm from "../../../_components/event-form";

interface EditEventFormProps {
  params: PageProps<"/dashboard/events/[eventId]/edit">["params"];
}

export default async function EditEventForm({ params }: EditEventFormProps) {
  const { eventId } = await params;
  const [user, event] = await Promise.all([getCurrentUserService(), getEventService(eventId)]);
  if (!event) notFound();
  // Staff and admins can see the event but not edit it.
  if (!canAccessEvent(user, "manage", event)) forbidden();
  // Cancelled and completed events are final, so the host lands on the details page.
  if (!isEventEditable(event.status)) redirect(`/dashboard/events/${event.id}`);

  return <EventForm event={event} />;
}

export function EditEventFormFallback() {
  return (
    <div className="flex flex-col gap-6 rounded-2xl border bg-card p-5 sm:p-8">
      {Array.from({ length: 5 }, (_, index) => (
        <div key={index} className="flex flex-col gap-2">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-11" />
        </div>
      ))}
    </div>
  );
}
