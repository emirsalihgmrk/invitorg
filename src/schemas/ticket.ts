import { z } from "zod";

import type { CheckInResult } from "@/constants/ticket";
import { createCheckInLogRowSchema, createTicketRowSchema } from "@/db/rows";
import type { EventRow, TicketRow, TicketTypeRow } from "@/db/rows";

// ── Query types ──

export type TicketListItem = Pick<
  TicketRow,
  "id" | "orderId" | "qrToken" | "holderName" | "status" | "checkedInAt"
> & {
  event: Pick<EventRow, "slug" | "title" | "venue" | "startsAt" | "status">;
  ticketType: Pick<TicketTypeRow, "name">;
};

// A scanned ticket, as check-in decides on it.
export type TicketDetail = Pick<
  TicketRow,
  "id" | "eventId" | "status" | "holderName" | "checkedInAt"
> & { ticketType: Pick<TicketTypeRow, "name"> };

// A ticket as the event's occupancy counts it.
export type TicketSeat = Pick<TicketRow, "ticketTypeId" | "status" | "checkedInAt">;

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

// Only check-in changes a ticket so far.
export const updateTicketSchema = createTicketRowSchema
  .pick({ checkedInAt: true, checkedInBy: true })
  .partial();
export type UpdateTicketInput = z.infer<typeof updateTicketSchema>;

// The event and the scanning user are separate parameters.
export const createCheckInLogSchema = createCheckInLogRowSchema.pick({
  ticketId: true,
  result: true,
});
export type CreateCheckInLogInput = z.infer<typeof createCheckInLogSchema>;

// ── Service input schemas ──

// The scanned (or typed) QR code; it is only looked up, never stored as given.
export const checkInSchema = z.object({
  qrToken: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, "Bilet kodunu girin")
    .max(64, "Geçersiz bilet kodu"),
});
export type CheckInInput = z.infer<typeof checkInSchema>;

// ── Service result types ──

// What the staff sees after a scan: the name on the ticket, nothing more.
// `ticket` is null for an invalid scan.
export interface CheckInOutcome {
  result: CheckInResult;
  ticket:
    | (Pick<TicketRow, "holderName" | "checkedInAt"> & { ticketType: Pick<TicketTypeRow, "name"> })
    | null;
}

// A ticket just issued for a paid order, as the tickets email shows it.
export type IssuedTicket = Pick<TicketRow, "ticketTypeId" | "holderName" | "qrToken"> & {
  ticketType: Pick<TicketTypeRow, "name">;
};

// `qrCodeSvg` is null once the ticket can no longer get anyone in.
export type TicketWithQrCode = TicketListItem & { qrCodeSvg: string | null };

// Seats sold (active tickets) and guests in, for the event and per ticket type.
export interface EventOccupancy {
  capacity: number;
  sold: number;
  checkedIn: number;
  ticketTypes: TicketTypeOccupancy[];
}

export interface TicketTypeOccupancy extends Pick<TicketTypeRow, "id" | "name" | "quota"> {
  sold: number;
  checkedIn: number;
}
