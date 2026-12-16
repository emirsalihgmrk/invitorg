import type { User } from "@/schemas/user";

// Who may do what on an event, decided from the user's attributes (global
// role) and the event's (host, staff). Services enforce it; pages use it only
// to hide what the user cannot do.

type EventAction = "view" | "manage" | "manageStaff" | "checkIn" | "viewOccupancy";

type EventRole = "host" | "staff" | "admin";

// Allergy and diet data (weeks 9-10) will be host-only: it is sensitive under KVKK.
const EVENT_PERMISSIONS: Record<EventAction, readonly EventRole[]> = {
  view: ["host", "staff", "admin"],
  manage: ["host"],
  manageStaff: ["host"],
  checkIn: ["host", "staff", "admin"],
  viewOccupancy: ["host", "staff", "admin"],
};

interface EventAttributes {
  hostId: string;
  staff: { userId: string }[];
}

function getEventRoles(user: User, event: EventAttributes): EventRole[] {
  const roles: EventRole[] = [];
  if (event.hostId === user.id) roles.push("host");
  if (event.staff.some(({ userId }) => userId === user.id)) roles.push("staff");
  if (user.role === "admin") roles.push("admin");
  return roles;
}

export function canAccessEvent(
  user: User | null,
  action: EventAction,
  event: EventAttributes,
): boolean {
  if (!user) return false;
  const allowed = EVENT_PERMISSIONS[action];
  return getEventRoles(user, event).some((role) => allowed.includes(role));
}
