// A `pending` order is the temporary hold on seats, valid until `expiresAt`.
export const ORDER_STATUSES = ["pending", "paid", "expired", "cancelled", "refunded"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const PAYMENT_STATUSES = ["pending", "succeeded", "failed", "refunded"] as const;

// Long enough to pay, short enough that abandoned checkouts free seats quickly.
export const ORDER_HOLD_MINUTES = 10;

// Small events: one guest should not be able to take a large share of the seats.
export const MAX_SEATS_PER_ORDER = 10;

// The only status changes an order can make. A hold ends paid, expired or
// cancelled; a paid order can only be refunded. The rest are final.
const ORDER_STATUS_TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  pending: ["paid", "expired", "cancelled"],
  paid: ["refunded"],
  expired: [],
  cancelled: [],
  refunded: [],
};

export function canChangeOrderStatus(from: OrderStatus, to: OrderStatus): boolean {
  return ORDER_STATUS_TRANSITIONS[from].includes(to);
}

// A pending order past `expiresAt` holds nothing, even before the cleanup job
// marks it `expired`, so seat counts never depend on that job having run.
// getOrderItems applies the same rule in SQL.
export function isOrderHoldExpired(status: OrderStatus, expiresAt: Date, now: Date): boolean {
  return status === "pending" && expiresAt <= now;
}
