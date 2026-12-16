import { asc, desc, eq, inArray, or } from "drizzle-orm";

import { db } from "@/db";
import { eventStaffTable, eventsTable, ticketTypesTable } from "@/db/schema";
import type { EventDetail, EventListItem, EventWithStaff } from "@/schemas/event";

// getEvent and getEventBySlug read the same shape by different keys.
const EVENT_DETAIL_QUERY = {
  columns: {
    id: true,
    hostId: true,
    slug: true,
    title: true,
    description: true,
    venue: true,
    startsAt: true,
    capacity: true,
    isPrivate: true,
    status: true,
    refundPolicy: true,
  },
  with: {
    ticketTypes: {
      columns: { id: true, name: true, price: true, quota: true },
      orderBy: asc(ticketTypesTable.createdAt),
    },
  },
} as const;

// The events the user hosts or is staff of.
export async function getEvents(userId: string): Promise<EventListItem[]> {
  const staffEventIds = db
    .select({ id: eventStaffTable.eventId })
    .from(eventStaffTable)
    .where(eq(eventStaffTable.userId, userId));

  return db.query.eventsTable.findMany({
    columns: {
      id: true,
      hostId: true,
      title: true,
      venue: true,
      startsAt: true,
      capacity: true,
      isPrivate: true,
      status: true,
    },
    where: or(eq(eventsTable.hostId, userId), inArray(eventsTable.id, staffEventIds)),
    orderBy: desc(eventsTable.startsAt),
  });
}

export async function getEvent(eventId: string): Promise<EventWithStaff | undefined> {
  return db.query.eventsTable.findFirst({
    ...EVENT_DETAIL_QUERY,
    with: {
      ...EVENT_DETAIL_QUERY.with,
      staff: {
        columns: { userId: true },
        with: { user: { columns: { name: true, email: true } } },
        orderBy: asc(eventStaffTable.createdAt),
      },
    },
    where: eq(eventsTable.id, eventId),
  });
}

// Guests never get the staff list.
export async function getEventBySlug(slug: string): Promise<EventDetail | undefined> {
  return db.query.eventsTable.findFirst({
    ...EVENT_DETAIL_QUERY,
    where: eq(eventsTable.slug, slug),
  });
}
