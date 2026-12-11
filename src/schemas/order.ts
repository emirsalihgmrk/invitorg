import { z } from "zod";

import { MAX_SEATS_PER_ORDER } from "@/constants/order";
import { createOrderItemRowSchema, createOrderRowSchema, createPaymentRowSchema } from "@/db/rows";
import type { EventRow, OrderItemRow, OrderRow, PaymentRow, TicketTypeRow } from "@/db/rows";
import type { EventSummary } from "@/schemas/event";
import type { User } from "@/schemas/user";

// ── Query types ──

export type OrderDetail = Pick<
  OrderRow,
  "id" | "userId" | "eventId" | "status" | "total" | "expiresAt"
> & {
  event: Pick<EventRow, "id" | "slug" | "title" | "venue" | "startsAt">;
  items: OrderItem[];
  // Only the latest checkout attempt, if any.
  payments: Pick<PaymentRow, "status">[];
};

export type OrderItem = Pick<OrderItemRow, "id" | "ticketTypeId" | "quantity" | "unitPrice"> & {
  ticketType: Pick<TicketTypeRow, "name">;
};

export type PaymentDetail = Pick<PaymentRow, "id" | "status"> & {
  order: Pick<OrderRow, "id" | "eventId" | "total" | "expiresAt"> & {
    event: EventSummary;
    items: Pick<OrderItem, "ticketTypeId" | "quantity" | "ticketType">[];
    // The buyer, whose name goes on the tickets.
    user: Pick<User, "name" | "email">;
  };
};

// An item of an order that takes seats: paid, or pending and not yet expired.
export type HeldOrderItem = Pick<OrderItemRow, "ticketTypeId" | "quantity">;

// What placing an order checks and prices under lock.
export type LockedTicketType = Pick<TicketTypeRow, "id" | "name" | "price" | "quota">;

// ── DAL input schemas ──

// Both fields are derived by the server, so this is never client input.
export const createOrderSchema = createOrderRowSchema.pick({ total: true, expiresAt: true });
export type CreateOrderInput = z.infer<typeof createOrderSchema>;

// The ticket type varies per item of one bulk insert, so unlike other relation
// ids it is part of the input; the order id is a separate parameter.
export const createOrderItemSchema = createOrderItemRowSchema
  .pick({ ticketTypeId: true, quantity: true, unitPrice: true })
  .extend({
    ticketTypeId: z.uuid("Bilet türü bulunamadı"),
    quantity: z
      .number({ error: "Bilet adedini seçin" })
      .int("Bilet adedi tam sayı olmalı")
      .min(1, "Bilet adedi en az 1 olmalı")
      .max(MAX_SEATS_PER_ORDER, `Bir siparişte en fazla ${MAX_SEATS_PER_ORDER} bilet alınabilir`),
    unitPrice: z.number().int().min(0),
  });
export type CreateOrderItemInput = z.infer<typeof createOrderItemSchema>;

export const updateOrderSchema = createOrderRowSchema.pick({ status: true }).partial();
export type UpdateOrderInput = z.infer<typeof updateOrderSchema>;

export const createPaymentSchema = createPaymentRowSchema.pick({
  provider: true,
  providerRef: true,
});
export type CreatePaymentInput = z.infer<typeof createPaymentSchema>;

export const updatePaymentSchema = createPaymentRowSchema
  .pick({ status: true, rawPayload: true })
  // The provider's response as it came, kept for auditing; it gets no shape.
  .extend({ rawPayload: z.unknown() })
  .partial();
export type UpdatePaymentInput = z.infer<typeof updatePaymentSchema>;

// ── Service input schemas ──

// Prices and the total come from the server, never from the client.
export const placeOrderSchema = z.object({
  items: z
    .array(createOrderItemSchema.pick({ ticketTypeId: true, quantity: true }))
    .min(1, "En az bir bilet seçin")
    .refine(
      (items) => new Set(items.map(({ ticketTypeId }) => ticketTypeId)).size === items.length,
      "Her bilet türü yalnızca bir kez seçilebilir",
    )
    .refine(
      (items) => items.reduce((sum, { quantity }) => sum + quantity, 0) <= MAX_SEATS_PER_ORDER,
      `Bir siparişte en fazla ${MAX_SEATS_PER_ORDER} bilet alınabilir`,
    ),
});
export type PlaceOrderInput = z.infer<typeof placeOrderSchema>;

// ── Service result types ──

export interface TicketTypeAvailability {
  ticketTypeId: string;
  remaining: number;
}

// The order a checkout token belongs to, and whether iyzico gave the attempt a
// final result (paid or declined). Without one (iyzico unreachable), the
// webhook answers 500 so that iyzico sends it again.
export interface PaymentConfirmation {
  orderId: string;
  isSettled: boolean;
}
