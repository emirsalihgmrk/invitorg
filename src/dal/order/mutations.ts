import { and, eq, lte } from "drizzle-orm";

import type { OrderStatus, PaymentStatus } from "@/constants/order";
import { db } from "@/db";
import type { Transaction } from "@/db";
import { orderItemsTable, ordersTable, paymentsTable } from "@/db/schema";
import type {
  CreateOrderInput,
  CreateOrderItemInput,
  CreatePaymentInput,
  UpdateOrderInput,
  UpdatePaymentInput,
} from "@/schemas/order";

export async function createOrder(
  userId: string,
  eventId: string,
  input: CreateOrderInput,
  tx?: Transaction,
): Promise<{ id: string }> {
  const executor = tx ?? db;
  const [row] = await executor
    .insert(ordersTable)
    .values({ ...input, userId, eventId })
    .returning({ id: ordersTable.id });
  return row;
}

export async function createOrderItems(
  orderId: string,
  inputs: CreateOrderItemInput[],
  tx?: Transaction,
): Promise<void> {
  const executor = tx ?? db;
  await executor.insert(orderItemsTable).values(inputs.map((input) => ({ ...input, orderId })));
}

// Guarded: the order changes only while it is still in `fromStatus`, so of two
// concurrent changes only one wins; undefined means this one lost.
export async function updateOrder(
  orderId: string,
  fromStatus: OrderStatus,
  input: UpdateOrderInput,
  tx?: Transaction,
): Promise<{ id: string } | undefined> {
  const executor = tx ?? db;
  const [row] = await executor
    .update(ordersTable)
    .set(input)
    .where(and(eq(ordersTable.id, orderId), eq(ordersTable.status, fromStatus)))
    .returning({ id: ordersTable.id });
  return row;
}

export async function createPayment(
  orderId: string,
  input: CreatePaymentInput,
  tx?: Transaction,
): Promise<void> {
  const executor = tx ?? db;
  await executor.insert(paymentsTable).values({ ...input, orderId });
}

// Guarded like updateOrder: of a callback and a webhook confirming the same
// payment, only one moves it out of `fromStatus`; undefined means this one lost.
export async function updatePayment(
  paymentId: string,
  fromStatus: PaymentStatus,
  input: UpdatePaymentInput,
  tx?: Transaction,
): Promise<{ id: string } | undefined> {
  const executor = tx ?? db;
  const [row] = await executor
    .update(paymentsTable)
    .set(input)
    .where(and(eq(paymentsTable.id, paymentId), eq(paymentsTable.status, fromStatus)))
    .returning({ id: paymentsTable.id });
  return row;
}

// Updates a guest's orders for an event that are in `fromStatus`.
export async function updateOrders(
  userId: string,
  eventId: string,
  fromStatus: OrderStatus,
  input: UpdateOrderInput,
  tx?: Transaction,
): Promise<void> {
  const executor = tx ?? db;
  await executor
    .update(ordersTable)
    .set(input)
    .where(
      and(
        eq(ordersTable.userId, userId),
        eq(ordersTable.eventId, eventId),
        eq(ordersTable.status, fromStatus),
      ),
    );
}

// Updates every order in `fromStatus` whose hold has ended by `now`, the rule
// of isOrderHoldExpired.
export async function updateOrdersByExpiry(
  now: Date,
  fromStatus: OrderStatus,
  input: UpdateOrderInput,
  tx?: Transaction,
): Promise<void> {
  const executor = tx ?? db;
  await executor
    .update(ordersTable)
    .set(input)
    .where(and(lte(ordersTable.expiresAt, now), eq(ordersTable.status, fromStatus)));
}
