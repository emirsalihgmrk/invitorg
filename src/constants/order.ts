// A `pending` order is the temporary hold on seats, valid until `expiresAt`.
export const ORDER_STATUSES = ["pending", "paid", "expired", "cancelled", "refunded"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

// One payment row per checkout attempt: `pending` while the payment page is
// open, `refunded` when a payment that came too late was cancelled or refunded.
export const PAYMENT_STATUSES = ["pending", "succeeded", "failed", "refunded"] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const PAYMENT_PROVIDERS = ["iyzico"] as const;
export type PaymentProvider = (typeof PAYMENT_PROVIDERS)[number];

// Long enough to pay, short enough that abandoned checkouts free seats quickly.
export const ORDER_HOLD_MINUTES = 10;

// A payment started with less of the hold left would likely finish after it
// and be refunded.
export const MIN_PAYMENT_MINUTES = 2;

// An iyzico checkout token lives about 30 minutes; past twice that the payment
// page can no longer be paid, so an unfinished checkout has been abandoned.
const PAYMENT_ABANDON_MINUTES = 60;

export function isPaymentAbandoned(createdAt: Date, now: Date): boolean {
  return now.getTime() - createdAt.getTime() >= PAYMENT_ABANDON_MINUTES * 60_000;
}

// Payments the cleanup job reads in one run; the rest wait a run.
export const PAYMENT_RECONCILE_BATCH_SIZE = 100;

// A payment a check leaves pending (not paid yet, or iyzico failed) is checked
// again later and later: 5, 10, 20 … minutes, at most 6 hours. One whose check
// keeps failing moves to the back instead of using up every run's time budget.
// An unpaid page is still closed as abandoned, about 25 minutes later than
// isPaymentAbandoned alone would.
const RECONCILE_BACKOFF_MINUTES = 5;
const MAX_RECONCILE_BACKOFF_MINUTES = 360;

export function getNextReconcileAt(attempts: number, now: Date): Date {
  const minutes = Math.min(
    RECONCILE_BACKOFF_MINUTES * 2 ** (attempts - 1),
    MAX_RECONCILE_BACKOFF_MINUTES,
  );
  return new Date(now.getTime() + minutes * 60_000);
}

// Every payment that can close on its own has closed by its fifth check (an
// abandoned page, about 85 minutes old), so one still pending after this many
// checks keeps failing and is logged for a manual look on each further check.
export const PAYMENT_RECONCILE_ALERT_ATTEMPTS = 6;

// The cleanup job starts no new payment after this many seconds. With iyzico's
// 10 second request timeout, the last one ends well within the cron route's
// maxDuration (60), so the run is never stopped halfway through a payment.
export const PAYMENT_RECONCILE_SECONDS = 40;

// The platform's cut of each sale; the rest goes to the host's iyzico
// sub-merchant account.
const PLATFORM_COMMISSION_PERCENT = 0;

export function getHostShare(amount: number): number {
  return amount - Math.round((amount * PLATFORM_COMMISSION_PERCENT) / 100);
}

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
