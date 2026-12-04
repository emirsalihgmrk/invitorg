import { and, asc, desc, eq, gt, inArray, isNull, lt, lte, or, sql } from "drizzle-orm";

import type { PaymentProvider, PaymentStatus } from "@/constants/order";
import { db } from "@/db";
import type { Transaction } from "@/db";
import { orderItemsTable, ordersTable, paymentsTable, ticketTypesTable } from "@/db/schema";
import type { TicketType } from "@/schemas/event";
import type { HeldOrderItem, OrderDetail, Payment, PaymentDetail } from "@/schemas/order";

export async function getOrder(orderId: string): Promise<OrderDetail | undefined> {
  return db.query.ordersTable.findFirst({
    columns: { id: true, userId: true, status: true, total: true, expiresAt: true },
    where: eq(ordersTable.id, orderId),
    with: {
      event: { columns: { id: true, slug: true, title: true, venue: true, startsAt: true } },
      items: {
        columns: { id: true, ticketTypeId: true, quantity: true, unitPrice: true },
        with: { ticketType: { columns: { name: true } } },
      },
      payments: { columns: { status: true }, orderBy: desc(paymentsTable.createdAt), limit: 1 },
    },
  });
}

export async function getPayment(
  provider: PaymentProvider,
  providerRef: string,
): Promise<PaymentDetail | undefined> {
  return db.query.paymentsTable.findFirst({
    columns: { id: true, status: true, createdAt: true },
    where: and(eq(paymentsTable.provider, provider), eq(paymentsTable.providerRef, providerRef)),
    with: {
      order: {
        columns: { id: true, total: true, expiresAt: true },
        with: { items: { columns: { ticketTypeId: true } } },
      },
    },
  });
}

// Payments due for a check at `now`: never checked first (oldest first), then
// the ones whose next check is the most overdue.
export async function getPayments(
  provider: PaymentProvider,
  status: PaymentStatus,
  createdBefore: Date,
  now: Date,
  limit: number,
): Promise<Payment[]> {
  return db.query.paymentsTable.findMany({
    columns: { id: true, providerRef: true, reconcileAttempts: true },
    where: and(
      eq(paymentsTable.provider, provider),
      eq(paymentsTable.status, status),
      lt(paymentsTable.createdAt, createdBefore),
      or(isNull(paymentsTable.nextReconcileAt), lte(paymentsTable.nextReconcileAt, now)),
    ),
    orderBy: [sql`${paymentsTable.nextReconcileAt} asc nulls first`, asc(paymentsTable.createdAt)],
    limit,
  });
}

// Rows are locked in id order, so two checkouts over the same ticket types
// always wait for each other instead of deadlocking.
export async function lockTicketTypes(
  ticketTypeIds: string[],
  tx: Transaction,
): Promise<TicketType[]> {
  return tx
    .select({
      id: ticketTypesTable.id,
      name: ticketTypesTable.name,
      price: ticketTypesTable.price,
      quota: ticketTypesTable.quota,
    })
    .from(ticketTypesTable)
    .where(inArray(ticketTypesTable.id, ticketTypeIds))
    .orderBy(asc(ticketTypesTable.id))
    .for("update");
}

// Filters on the order's status, which the relational API cannot do from the
// item side, hence the join. Pending orders past `expiresAt` hold no seats,
// the rule of isOrderHoldExpired.
export async function getOrderItems(
  ticketTypeIds: string[],
  now: Date,
  tx?: Transaction,
): Promise<HeldOrderItem[]> {
  const executor = tx ?? db;
  return executor
    .select({ ticketTypeId: orderItemsTable.ticketTypeId, quantity: orderItemsTable.quantity })
    .from(orderItemsTable)
    .innerJoin(ordersTable, eq(ordersTable.id, orderItemsTable.orderId))
    .where(
      and(
        inArray(orderItemsTable.ticketTypeId, ticketTypeIds),
        or(
          eq(ordersTable.status, "paid"),
          and(eq(ordersTable.status, "pending"), gt(ordersTable.expiresAt, now)),
        ),
      ),
    );
}
