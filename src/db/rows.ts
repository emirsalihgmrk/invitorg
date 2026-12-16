import { createInsertSchema, createSelectSchema } from "drizzle-zod";

import type { eventStaffTable } from "@/db/schema";
import {
  checkInLogsTable,
  eventsTable,
  orderItemsTable,
  ordersTable,
  paymentsTable,
  ticketsTable,
  ticketTypesTable,
  userTable,
} from "@/db/schema";

export type EventRow = typeof eventsTable.$inferSelect;
export const createEventRowSchema = createInsertSchema(eventsTable);

export type EventStaffRow = typeof eventStaffTable.$inferSelect;

export type TicketTypeRow = typeof ticketTypesTable.$inferSelect;
export const createTicketTypeRowSchema = createInsertSchema(ticketTypesTable);

export type OrderRow = typeof ordersTable.$inferSelect;
export const createOrderRowSchema = createInsertSchema(ordersTable);

export type OrderItemRow = typeof orderItemsTable.$inferSelect;
export const createOrderItemRowSchema = createInsertSchema(orderItemsTable);

export type PaymentRow = typeof paymentsTable.$inferSelect;
export const createPaymentRowSchema = createInsertSchema(paymentsTable);

export type TicketRow = typeof ticketsTable.$inferSelect;
export const createTicketRowSchema = createInsertSchema(ticketsTable);

export type CheckInLogRow = typeof checkInLogsTable.$inferSelect;
export const createCheckInLogRowSchema = createInsertSchema(checkInLogsTable);

export type UserRow = typeof userTable.$inferSelect;
export const userRowSchema = createSelectSchema(userTable);
