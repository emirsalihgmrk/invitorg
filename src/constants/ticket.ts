export const TICKET_STATUSES = ["active", "cancelled", "refunded"] as const;

export const CHECK_IN_RESULTS = ["valid", "already_used", "invalid"] as const;
export type CheckInResult = (typeof CHECK_IN_RESULTS)[number];
