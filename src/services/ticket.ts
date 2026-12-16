import { cache, createElement } from "react";
import { render, toPlainText } from "react-email";

import { isCheckInOpen, isEventOver } from "@/constants/event";
import type { CheckInResult } from "@/constants/ticket";
import { createCheckInLog, updateTicket } from "@/dal/ticket/mutations";
import { getTicketByQrToken, getTickets, getTicketsByEvent } from "@/dal/ticket/queries";
import { db } from "@/db";
import TicketsEmail from "@/emails/tickets-email";
import { sendEmail } from "@/lib/email";
import { AppError } from "@/lib/errors";
import { isUuid } from "@/lib/ids";
import { createQrCodeImage, createQrCodeSvg } from "@/lib/qr";
import { canAccessEvent } from "@/policies/event";
import type { EventSummary } from "@/schemas/event";
import { checkInSchema } from "@/schemas/ticket";
import type {
  CheckInInput,
  CheckInOutcome,
  EventOccupancy,
  IssuedTicket,
  TicketDetail,
  TicketListItem,
  TicketSeat,
  TicketWithQrCode,
} from "@/schemas/ticket";
import type { User } from "@/schemas/user";
import { getCurrentUserService } from "@/services/auth";
import { getEventService } from "@/services/event";

// ── Helpers ──

// Only a ticket that can still get someone in shows its QR code.
function isTicketUsable(ticket: TicketListItem, now: Date): boolean {
  return (
    ticket.status === "active" &&
    ticket.checkedInAt === null &&
    !isEventOver(ticket.event.status, ticket.event.startsAt, now)
  );
}

// ── Reads ──

// The signed-in user's tickets, soonest event first; only one order's when
// `orderId` is given.
export const getTicketsService = cache(async (orderId?: string): Promise<TicketWithQrCode[]> => {
  if (orderId !== undefined && !isUuid(orderId)) return [];
  const user = await getCurrentUserService();
  if (!user) return [];

  const tickets = await getTickets(user.id, orderId ?? null);
  tickets.sort((a, b) => a.event.startsAt.getTime() - b.event.startsAt.getTime());

  const now = new Date();
  return Promise.all(
    tickets.map(async (ticket) => ({
      ...ticket,
      qrCodeSvg: isTicketUsable(ticket, now) ? await createQrCodeSvg(ticket.qrToken) : null,
    })),
  );
});

// For the host, staff and admins of the event; null for anyone else.
export const getEventOccupancyService = cache(
  async (eventId: string): Promise<EventOccupancy | null> => {
    const [user, event] = await Promise.all([getCurrentUserService(), getEventService(eventId)]);
    if (!event || !canAccessEvent(user, "viewOccupancy", event)) return null;

    // Cancelled and refunded tickets no longer hold a seat.
    const tickets = (await getTicketsByEvent(event.id)).filter(({ status }) => status === "active");
    const countCheckedIn = (seats: TicketSeat[]) =>
      seats.filter(({ checkedInAt }) => checkedInAt !== null).length;

    return {
      capacity: event.capacity,
      sold: tickets.length,
      checkedIn: countCheckedIn(tickets),
      ticketTypes: event.ticketTypes.map(({ id, name, quota }) => {
        const seats = tickets.filter(({ ticketTypeId }) => ticketTypeId === id);
        return { id, name, quota, sold: seats.length, checkedIn: countCheckedIn(seats) };
      }),
    };
  },
);

// Only check-in reads a ticket by its code. Scoped to the event's check-in
// staff; a ticket of another event is not found here.
const getTicketByQrTokenService = cache(
  async (eventId: string, qrToken: string): Promise<TicketDetail | null> => {
    const [user, event] = await Promise.all([getCurrentUserService(), getEventService(eventId)]);
    if (!event || !canAccessEvent(user, "checkIn", event)) return null;
    const ticket = await getTicketByQrToken(qrToken);
    if (!ticket || ticket.eventId !== event.id) return null;
    return ticket;
  },
);

// ── Mutations ──

// Every scan is logged, invalid ones too.
export async function checkInTicketService(
  eventId: string,
  input: CheckInInput,
): Promise<CheckInOutcome> {
  const user = await getCurrentUserService();
  if (!user) throw new AppError("Giriş yapmanız gerekiyor");

  const data = checkInSchema.parse(input);

  const event = await getEventService(eventId);
  if (!event || !canAccessEvent(user, "checkIn", event)) {
    throw new AppError("Etkinlik bulunamadı");
  }
  const now = new Date();
  if (!isCheckInOpen(event.status, event.startsAt, now)) {
    throw new AppError("Bu etkinlikte giriş şu an açık değil");
  }
  const ticket = await getTicketByQrTokenService(event.id, data.qrToken);

  const result = await db.transaction(async (tx): Promise<CheckInResult> => {
    let result: CheckInResult = "invalid";
    if (ticket?.status === "active") {
      // The guarded update decides between two scans of the same code at once.
      const checkedIn =
        ticket.checkedInAt === null &&
        (await updateTicket(ticket.id, { checkedInAt: now, checkedInBy: user.id }, tx));
      result = checkedIn ? "valid" : "already_used";
    }
    await createCheckInLog(event.id, user.id, { ticketId: ticket?.id ?? null, result }, tx);
    return result;
  });

  if (result === "invalid" || !ticket) return { result: "invalid", ticket: null };
  return {
    result,
    ticket: {
      holderName: ticket.holderName,
      // Unknown when another scan won the race a moment ago.
      checkedInAt: result === "valid" ? now : ticket.checkedInAt,
      ticketType: ticket.ticketType,
    },
  };
}

// No session: called only by the order services, after the confirmation that
// issued these tickets.
export async function sendTicketsEmailService(
  recipient: Pick<User, "name" | "email">,
  orderUrl: string,
  event: EventSummary,
  tickets: IssuedTicket[],
): Promise<void> {
  const images = await Promise.all(tickets.map(({ qrToken }) => createQrCodeImage(qrToken)));
  const attachments = images.map((content, index) => ({
    filename: `bilet-${index + 1}.png`,
    content,
    contentId: `qr-${index + 1}`,
  }));

  const html = await render(
    createElement(TicketsEmail, {
      name: recipient.name.trim(),
      event,
      orderUrl,
      tickets: tickets.map((ticket, index) => ({ ...ticket, imageSrc: `cid:qr-${index + 1}` })),
    }),
  );

  await sendEmail({
    to: recipient.email,
    subject: `Biletleriniz: ${event.title}`,
    text: toPlainText(html),
    html,
    attachments,
  });
}
