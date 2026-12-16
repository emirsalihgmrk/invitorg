import { and, eq, isNull } from "drizzle-orm";

import { db } from "@/db";
import type { Transaction } from "@/db";
import { checkInLogsTable, ticketsTable } from "@/db/schema";
import type { CreateCheckInLogInput, CreateTicketInput, UpdateTicketInput } from "@/schemas/ticket";

export async function createTickets(
  orderId: string,
  eventId: string,
  inputs: CreateTicketInput[],
  tx?: Transaction,
): Promise<void> {
  const executor = tx ?? db;
  await executor
    .insert(ticketsTable)
    .values(inputs.map((input) => ({ ...input, orderId, eventId })));
}

// Guarded: only an active ticket that has not been checked in changes, so of
// two scans of the same code exactly one gets the row back.
export async function updateTicket(
  ticketId: string,
  input: UpdateTicketInput,
  tx?: Transaction,
): Promise<{ id: string } | undefined> {
  const executor = tx ?? db;
  const [row] = await executor
    .update(ticketsTable)
    .set(input)
    .where(
      and(
        eq(ticketsTable.id, ticketId),
        eq(ticketsTable.status, "active"),
        isNull(ticketsTable.checkedInAt),
      ),
    )
    .returning({ id: ticketsTable.id });
  return row;
}

export async function createCheckInLog(
  eventId: string,
  staffId: string,
  input: CreateCheckInLogInput,
  tx?: Transaction,
): Promise<void> {
  const executor = tx ?? db;
  await executor.insert(checkInLogsTable).values({ ...input, eventId, staffId });
}
