import { headers } from "next/headers";
import { connection } from "next/server";
import { cache } from "react";

import { isEventOnSale } from "@/constants/event";
import {
  canChangeOrderStatus,
  getHostShare,
  getNextReconcileAt,
  isOrderHoldExpired,
  isPaymentAbandoned,
  MIN_PAYMENT_MINUTES,
  ORDER_HOLD_MINUTES,
  PAYMENT_RECONCILE_ALERT_ATTEMPTS,
  PAYMENT_RECONCILE_BATCH_SIZE,
  PAYMENT_RECONCILE_SECONDS,
} from "@/constants/order";
import {
  createOrder,
  createOrderItems,
  createPayment,
  updateOrder,
  updateOrders,
  updatePayment,
} from "@/dal/order/mutations";
import {
  getOrder,
  getOrderItems,
  getPayment,
  getPayments,
  lockTicketTypes,
} from "@/dal/order/queries";
import { db } from "@/db";
import type { Transaction } from "@/db";
import { env } from "@/env";
import { AppError } from "@/lib/errors";
import { isUuid } from "@/lib/ids";
import {
  cancelPayment,
  initializeCheckoutForm,
  isPaymentRefunded,
  refundPayment,
  retrieveCheckoutForm,
} from "@/lib/iyzico";
import { placeOrderSchema } from "@/schemas/order";
import type {
  CreateOrderItemInput,
  HeldOrderItem,
  OrderDetail,
  Payment,
  PaymentDetail,
  PlaceOrderInput,
  TicketTypeAvailability,
} from "@/schemas/order";
import { getCurrentUserService } from "@/services/auth";
import { getEventBySlugService } from "@/services/event";

// ── Helpers ──

// Seats taken per ticket type id.
function countHeldSeats(items: HeldOrderItem[]): Map<string, number> {
  const held = new Map<string, number>();
  for (const { ticketTypeId, quantity } of items) {
    held.set(ticketTypeId, (held.get(ticketTypeId) ?? 0) + quantity);
  }
  return held;
}

// Locks the order's ticket types first, in the same order as placeOrderService,
// so no checkout can count seats between the hold check and the update. False
// when the hold is over or the order is no longer pending (cancelled, or paid
// in another tab).
async function markOrderPaid(order: PaymentDetail["order"], tx: Transaction): Promise<boolean> {
  await lockTicketTypes(
    order.items.map(({ ticketTypeId }) => ticketTypeId),
    tx,
  );
  if (isOrderHoldExpired("pending", order.expiresAt, new Date())) return false;
  return (await updateOrder(order.id, "pending", { status: "paid" }, tx)) !== undefined;
}

// Gives back a payment the order cannot take. A cancel leaves no trace on the
// card statement but works only until the bank's end of day; after that the
// payment can only be refunded, which needs the amount. iyzico documents no
// error code for a cancel that came too late, and a cancel can go through with
// its answer lost (a timeout), so a failed cancel is checked before refunding.
// A refund before the end of day fails (10223), so a cancel that failed for
// another reason is never turned into a refund on the card statement.
async function reversePayment(paymentId: string, amount: number | null): Promise<void> {
  try {
    await cancelPayment(paymentId);
  } catch (error) {
    if (await isPaymentRefunded(paymentId)) return;
    if (amount === null) throw error;
    await refundPayment(paymentId, amount);
  }
}

// One check of the cleanup job. The attempt is counted even when the check
// throws, and only while the payment is still pending, so a payment the check
// closed is left alone and one it keeps failing on is pushed back each time.
async function reconcilePayment({ id, providerRef, reconcileAttempts }: Payment): Promise<void> {
  await confirmPaymentService(providerRef).catch((error: unknown) => {
    console.error(error);
  });
  const attempts = reconcileAttempts + 1;
  const isStillPending =
    (await updatePayment(id, "pending", {
      reconcileAttempts: attempts,
      nextReconcileAt: getNextReconcileAt(attempts, new Date()),
    })) !== undefined;
  if (isStillPending && attempts >= PAYMENT_RECONCILE_ALERT_ATTEMPTS) {
    console.error(`Payment ${id} is still pending after ${attempts} checks; check it by hand`);
  }
}

// Only a live hold can be paid or confirmed.
function assertPendingOrder(order: OrderDetail | null): asserts order is OrderDetail {
  if (!order) throw new AppError("Sipariş bulunamadı");
  if (order.status === "expired") {
    throw new AppError("Ayırma süresi doldu, biletleri yeniden seçin");
  }
  if (order.status !== "pending") throw new AppError("Bu sipariş artık tamamlanamaz");
}

interface RequestContext {
  origin: string;
  ip: string;
}

// The callback URL follows the request host, so Vercel previews work too.
async function getRequestContext(): Promise<RequestContext> {
  const requestHeaders = await headers();
  const host = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host");
  const protocol = requestHeaders.get("x-forwarded-proto") ?? "http";
  return {
    origin: host ? `${protocol}://${host}` : env.BETTER_AUTH_URL,
    ip: requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim() || "127.0.0.1",
  };
}

// ── Reads ──

export const getOrderService = cache(async (orderId: string): Promise<OrderDetail | null> => {
  if (!isUuid(orderId)) return null;

  await connection(); // see getEventService
  const [user, order] = await Promise.all([getCurrentUserService(), getOrder(orderId)]);
  // An order is personal; to anyone else it does not exist.
  if (!user || !order || order.userId !== user.id) return null;
  // Report what the cleanup job will write, so callers never act on a hold
  // that is already over.
  if (isOrderHoldExpired(order.status, order.expiresAt, new Date())) {
    return { ...order, status: "expired" };
  }
  return order;
});

// For the payment callback and webhook, which carry no session: the token is an
// unguessable secret issued by iyzico, and its result is fetched from iyzico
// before anything is written.
const getPaymentService = cache(async (token: string): Promise<PaymentDetail | null> => {
  const payment = await getPayment("iyzico", token);
  return payment ?? null;
});

// For the cleanup job, which has no session either: it only hands the tokens
// to confirmPaymentService, so nothing read here reaches anyone.
const getPaymentsService = cache(async (createdBefore: Date, now: Date): Promise<Payment[]> => {
  return getPayments("iyzico", "pending", createdBefore, now, PAYMENT_RECONCILE_BATCH_SIZE);
});

// A snapshot for the ticket picker; placeOrderService checks again under lock.
// null when the event does not sell tickets (a draft, over, or cancelled).
export const getTicketAvailabilityService = cache(
  async (eventSlug: string): Promise<TicketTypeAvailability[] | null> => {
    const event = await getEventBySlugService(eventSlug);
    const now = new Date();
    if (!event || !isEventOnSale(event.status, event.startsAt, now)) return null;

    const held = countHeldSeats(
      await getOrderItems(
        event.ticketTypes.map(({ id }) => id),
        now,
      ),
    );
    return event.ticketTypes.map(({ id, quota }) => ({
      ticketTypeId: id,
      remaining: Math.max(0, quota - (held.get(id) ?? 0)),
    }));
  },
);

// ── Mutations ──

// Holds the seats as a pending order until it is paid or expires. Returns the
// new order's id.
export async function placeOrderService(
  eventSlug: string,
  input: PlaceOrderInput,
): Promise<string> {
  const user = await getCurrentUserService();
  if (!user) throw new AppError("Bilet almak için giriş yapın");

  const data = placeOrderSchema.parse(input);

  const event = await getEventBySlugService(eventSlug);
  if (!event) throw new AppError("Etkinlik bulunamadı");
  if (!isEventOnSale(event.status, event.startsAt, new Date())) {
    throw new AppError("Bu etkinlik için bilet satışı kapalı");
  }
  // Ticket type ids come from the client, so they must belong to this event.
  const ticketTypeIds = data.items.map(({ ticketTypeId }) => ticketTypeId);
  if (!ticketTypeIds.every((id) => event.ticketTypes.some((ticketType) => ticketType.id === id))) {
    throw new AppError("Bilet türü bulunamadı");
  }

  return db.transaction(async (tx) => {
    // Quotas never add up to more than the event capacity, so locking the
    // ticket types is enough to never sell past capacity either.
    const ticketTypes = await lockTicketTypes(ticketTypeIds, tx);

    // One hold per guest and event: a new checkout replaces the previous one,
    // whose seats are counted as free below. A failed checkout rolls this back.
    await updateOrders(
      { userId: user.id, eventId: event.id },
      "pending",
      { status: "cancelled" },
      tx,
    );

    const now = new Date();
    const held = countHeldSeats(await getOrderItems(ticketTypeIds, now, tx));

    const items = data.items.map(({ ticketTypeId, quantity }): CreateOrderItemInput => {
      const ticketType = ticketTypes.find(({ id }) => id === ticketTypeId);
      if (!ticketType) throw new AppError("Bilet türü bulunamadı");
      const remaining = ticketType.quota - (held.get(ticketType.id) ?? 0);
      if (quantity > remaining) {
        throw new AppError(
          remaining > 0
            ? `"${ticketType.name}" için yalnızca ${remaining} yer kaldı`
            : `"${ticketType.name}" tükendi`,
        );
      }
      return { ticketTypeId, quantity, unitPrice: ticketType.price };
    });

    const total = items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
    const expiresAt = new Date(now.getTime() + ORDER_HOLD_MINUTES * 60_000);
    const { id } = await createOrder(user.id, event.id, { total, expiresAt }, tx);
    await createOrderItems(id, items, tx);
    return id;
  });
}

export async function cancelOrderService(orderId: string): Promise<void> {
  const user = await getCurrentUserService();
  if (!user) throw new AppError("Giriş yapmanız gerekiyor");

  // getOrderService returns only the user's own orders, so someone else's
  // order is "not found" here, exactly like a missing one.
  const order = await getOrderService(orderId);
  if (!order) throw new AppError("Sipariş bulunamadı");
  if (!canChangeOrderStatus(order.status, "cancelled")) {
    throw new AppError("Bu sipariş artık iptal edilemez");
  }

  // The status may have changed since the read (paid, cancelled in another tab).
  const cancelled = await updateOrder(order.id, order.status, { status: "cancelled" });
  if (!cancelled) throw new AppError("Bu sipariş artık iptal edilemez");
}

// Opens an iyzico payment page for a pending order and returns its URL. Every
// call is a new checkout attempt with its own payment row.
export async function startPaymentService(orderId: string): Promise<string> {
  const user = await getCurrentUserService();
  if (!user) throw new AppError("Giriş yapmanız gerekiyor");

  const order = await getOrderService(orderId);
  assertPendingOrder(order);
  if (order.total === 0) throw new AppError("Ücretsiz sipariş ödeme gerektirmez");
  if (order.expiresAt.getTime() - Date.now() < MIN_PAYMENT_MINUTES * 60_000) {
    throw new AppError("Ayırma süresi dolmak üzere, biletleri yeniden seçin");
  }

  const { origin, ip } = await getRequestContext();
  const { token, paymentPageUrl } = await initializeCheckoutForm({
    orderId: order.id,
    amount: order.total,
    // iyzico rejects zero-priced basket items; free ones add nothing to the total.
    items: order.items
      .filter(({ unitPrice }) => unitPrice > 0)
      .map((item) => {
        const amount = item.quantity * item.unitPrice;
        return {
          id: item.id,
          name: item.ticketType.name,
          amount,
          // Becomes the event host's own sub-merchant once hosts onboard.
          subMerchantKey: env.IYZICO_SUB_MERCHANT_KEY,
          subMerchantAmount: getHostShare(amount),
        };
      }),
    buyer: { id: user.id, name: user.name, email: user.email, ip },
    callbackUrl: `${origin}/api/payments/iyzico/callback`,
  });
  await createPayment(order.id, { provider: "iyzico", providerRef: token });
  return paymentPageUrl;
}

// A free order has nothing to pay, so it is confirmed without the provider.
export async function confirmFreeOrderService(orderId: string): Promise<void> {
  const user = await getCurrentUserService();
  if (!user) throw new AppError("Giriş yapmanız gerekiyor");

  const order = await getOrderService(orderId);
  assertPendingOrder(order);
  if (order.total !== 0) throw new AppError("Bu sipariş için ödeme gerekiyor");

  const isPaid = await db.transaction((tx) => markOrderPaid(order, tx));
  if (!isPaid) throw new AppError("Bu sipariş artık onaylanamaz");
}

// Records the result of a checkout attempt. Called by the payment callback, the
// webhook and the cleanup job, possibly at once and more than once, so only the
// call that moves the payment row out of its status acts. Returns the order id,
// or null for an unknown token. No session: no caller carries one, and the
// result is read from iyzico rather than taken from the request.
export async function confirmPaymentService(token: string): Promise<string | null> {
  const payment = await getPaymentService(token);
  if (!payment) return null;
  const { order } = payment;
  // A failed attempt is checked again: the guest may retry on the same page.
  if (payment.status === "succeeded" || payment.status === "refunded") return order.id;

  const result = await retrieveCheckoutForm(token).catch((error: unknown) => {
    console.error(error);
    return null;
  });
  // On a provider error the payment stays pending; the other channel or the
  // cleanup job settles it. Any other status means the guest has not finished
  // on the payment page, which is final once the page can no longer be paid.
  if (!result) return order.id;
  if (
    result.paymentStatus === "FAILURE" ||
    (result.paymentStatus !== "SUCCESS" && isPaymentAbandoned(payment.createdAt, new Date()))
  ) {
    await updatePayment(payment.id, payment.status, { status: "failed", rawPayload: result.raw });
    return order.id;
  }
  if (result.paymentStatus !== "SUCCESS") return order.id;

  // Read from iyzico, never from the callback request, so it can be trusted.
  const isExpectedPayment =
    result.fraudStatus === 1 &&
    result.basketId === order.id &&
    result.paidAmount === order.total &&
    result.currency === "TRY";

  const mustCancel = await db.transaction(async (tx) => {
    const won = await updatePayment(
      payment.id,
      payment.status,
      { status: "succeeded", rawPayload: result.raw },
      tx,
    );
    if (!won) return false;
    return !(isExpectedPayment && (await markOrderPaid(order, tx)));
  });

  // A payment the order cannot take (the hold is over, or another attempt paid
  // it) is given back. Outside the transaction, so a slow provider call never
  // holds the seat locks.
  if (mustCancel && result.paymentId) {
    try {
      await reversePayment(result.paymentId, result.paidAmount);
      await updatePayment(payment.id, "succeeded", { status: "refunded" });
    } catch (error) {
      // Left as succeeded on an unpaid order, which shows it needs a manual refund.
      console.error(error);
    }
  }
  return order.id;
}

// Run by the cron route, which has verified the cron secret, so there is no
// session. Closes the holds that are over, then the checkouts whose callback
// and webhook never arrived or could not reach iyzico. Safe at any frequency:
// every write is guarded by the status it changes.
export async function expireOrdersService(): Promise<void> {
  const now = new Date();
  // First, so it never waits for iyzico. The order makes no difference to the
  // payments below: none of them can pay an order whose hold is over.
  await updateOrders({ expiresBefore: now }, "pending", { status: "expired" });

  // A payment this old belongs to a hold that is already over, so a success
  // found here is given back, never paid: the guest was never told the order
  // went through, and the seats may have been sold since.
  const payments = await getPaymentsService(
    new Date(now.getTime() - ORDER_HOLD_MINUTES * 60_000),
    now,
  );
  const deadline = now.getTime() + PAYMENT_RECONCILE_SECONDS * 1000;
  for (const payment of payments) {
    if (Date.now() >= deadline) break;
    // One at a time, and one failure never stops the rest.
    await reconcilePayment(payment).catch((error: unknown) => {
      console.error(error);
    });
  }
}
