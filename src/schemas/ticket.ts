import type { z } from "zod";

import { createTicketRowSchema } from "@/db/rows";
import type { EventRow, TicketRow, TicketTypeRow } from "@/db/rows";

// ── Query types ──

export type TicketListItem = Pick<
  TicketRow,
  "id" | "orderId" | "qrToken" | "holderName" | "status" | "checkedInAt"
> & {
  event: Pick<EventRow, "slug" | "title" | "venue" | "startsAt" | "status">;
  ticketType: Pick<TicketTypeRow, "name">;
};

// ── DAL input schemas ──

// All fields are derived by the server, so this is never client input. The
// ticket type varies per ticket of one bulk insert, so unlike other relation
// ids it is part of the input; the order and event ids are separate parameters.
export const createTicketSchema = createTicketRowSchema.pick({
  ticketTypeId: true,
  holderName: true,
  qrToken: true,
});
export type CreateTicketInput = z.infer<typeof createTicketSchema>;

// ── Service result types ──

// A ticket just issued for a paid order, as the tickets email shows it.
export type IssuedTicket = Pick<TicketRow, "ticketTypeId" | "holderName" | "qrToken"> & {
  ticketType: Pick<TicketTypeRow, "name">;
};

// `qrCodeSvg` is null once the ticket can no longer get anyone in.
export type TicketWithQrCode = TicketListItem & { qrCodeSvg: string | null };
