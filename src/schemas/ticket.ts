import type { z } from "zod";

import { createTicketRowSchema } from "@/db/rows";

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
