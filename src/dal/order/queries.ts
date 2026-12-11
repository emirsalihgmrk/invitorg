import { and, asc, desc, eq, gt, inArray, or } from "drizzle-orm";

import type { PaymentProvider } from "@/constants/order";
import { db } from "@/db";
import type { Transaction } from "@/db";
import { orderItemsTable, ordersTable, paymentsTable, ticketTypesTable } from "@/db/schema";
import type { HeldOrderItem, LockedTicketType, OrderDetail, PaymentDetail } from "@/schemas/order";

export async function getOrder(orderId: string): Promise<OrderDetail | undefined> {
  return db.query.ordersTable.findFirst({
    columns: { id: true, userId: true, eventId: true, status: true, total: true, expiresAt: true },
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
    columns: { id: true, status: true },
    where: and(eq(paymentsTable.provider, provider), eq(paymentsTable.providerRef, providerRef)),
    with: {
      order: {
        columns: { id: true, eventId: true, total: true, expiresAt: true },
        with: {
          event: { columns: { title: true, venue: true, startsAt: true } },
          items: {
            columns: { ticketTypeId: true, quantity: true },
            with: { ticketType: { columns: { name: true } } },
          },
          user: { columns: { name: true, email: true } },
        },
      },
    },
  });
}

// Rows are locked in id order, so two checkouts over the same ticket types
// always wait for each other instead of deadlocking.
export async function lockTicketTypes(
  ticketTypeIds: string[],
  tx: Transaction,
): Promise<LockedTicketType[]> {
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
