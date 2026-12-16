export const EVENT_STATUSES = ["draft", "published", "cancelled", "completed"] as const;
export type EventStatus = (typeof EVENT_STATUSES)[number];

// The only status changes an event can make. A published event never goes back
// to draft (guests may already hold seats); cancelled and completed are final.
const EVENT_STATUS_TRANSITIONS: Record<EventStatus, readonly EventStatus[]> = {
  draft: ["published"],
  published: ["cancelled", "completed"],
  cancelled: [],
  completed: [],
};

export function canChangeEventStatus(from: EventStatus, to: EventStatus): boolean {
  return EVENT_STATUS_TRANSITIONS[from].includes(to);
}

// A final event (no way out of its status) no longer changes at all.
export function isEventEditable(status: EventStatus): boolean {
  return EVENT_STATUS_TRANSITIONS[status].length > 0;
}

// Drafts are seen only by their host. Once published, an event stays reachable
// by its link, also after it is cancelled or completed, so guests can see that.
export function isEventVisible(status: EventStatus): boolean {
  return status !== "draft";
}

// Only a published event that has not started sells tickets; the host's draft
// preview does not.
export function isEventOnSale(status: EventStatus, startsAt: Date, now: Date): boolean {
  return status === "published" && startsAt > now;
}

// Late guests still need their ticket after the start, so an event counts as
// over only this long after it began.
export const CHECK_IN_WINDOW_HOURS = 12;

export function isEventOver(status: EventStatus, startsAt: Date, now: Date): boolean {
  if (status === "cancelled" || status === "completed") return true;
  return startsAt.getTime() + CHECK_IN_WINDOW_HOURS * 3_600_000 <= now.getTime();
}

// Check-in opens once the event is published (no earlier limit, so a guest can
// come early and the flow can be tried before the day) and closes with it.
export function isCheckInOpen(status: EventStatus, startsAt: Date, now: Date): boolean {
  return status === "published" && !isEventOver(status, startsAt, now);
}

// A published event may already have orders, so it is cancelled instead.
export function isEventDeletable(status: EventStatus): boolean {
  return status === "draft";
}

// Once published, guests may already hold or own seats of a ticket type, so
// its price and quota must not change underneath them.
export function areTicketTypesEditable(status: EventStatus): boolean {
  return status === "draft";
}
