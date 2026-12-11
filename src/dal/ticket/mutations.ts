import { db } from "@/db";
import type { Transaction } from "@/db";
import { ticketsTable } from "@/db/schema";
import type { CreateTicketInput } from "@/schemas/ticket";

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
