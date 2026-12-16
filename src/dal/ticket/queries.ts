import { and, eq, inArray } from "drizzle-orm";

import { db } from "@/db";
import { ordersTable, ticketsTable } from "@/db/schema";
import type { TicketDetail, TicketListItem, TicketSeat } from "@/schemas/ticket";

// Tickets carry no user id; they belong to the buyer of their order.
export async function getTickets(
  userId: string,
  orderId: string | null,
): Promise<TicketListItem[]> {
  const orderIds = db
    .select({ id: ordersTable.id })
    .from(ordersTable)
    .where(and(eq(ordersTable.userId, userId), orderId ? eq(ordersTable.id, orderId) : undefined));

  return db.query.ticketsTable.findMany({
    columns: {
      id: true,
      orderId: true,
      qrToken: true,
      holderName: true,
      status: true,
      checkedInAt: true,
    },
    where: inArray(ticketsTable.orderId, orderIds),
    with: {
      event: { columns: { slug: true, title: true, venue: true, startsAt: true, status: true } },
      ticketType: { columns: { name: true } },
    },
  });
}

export async function getTicketByQrToken(qrToken: string): Promise<TicketDetail | undefined> {
  return db.query.ticketsTable.findFirst({
    columns: { id: true, eventId: true, status: true, holderName: true, checkedInAt: true },
    where: eq(ticketsTable.qrToken, qrToken),
    with: { ticketType: { columns: { name: true } } },
  });
}

export async function getTicketsByEvent(eventId: string): Promise<TicketSeat[]> {
  return db.query.ticketsTable.findMany({
    columns: { ticketTypeId: true, status: true, checkedInAt: true },
    where: eq(ticketsTable.eventId, eventId),
  });
}
