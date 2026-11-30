import { and, eq } from "drizzle-orm";

import type { OrderStatus } from "@/constants/order";
import { db } from "@/db";
import type { Transaction } from "@/db";
import { orderItemsTable, ordersTable } from "@/db/schema";
import type { CreateOrderInput, CreateOrderItemInput, UpdateOrderInput } from "@/schemas/order";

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

// Updates every order of a user for one event that is in `fromStatus`.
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
