import { cache, createElement } from "react";
import { render, toPlainText } from "react-email";

import { isEventOver } from "@/constants/event";
import { getTickets } from "@/dal/ticket/queries";
import TicketsEmail from "@/emails/tickets-email";
import { sendEmail } from "@/lib/email";
import { isUuid } from "@/lib/ids";
import { createQrCodeImage, createQrCodeSvg } from "@/lib/qr";
import type { EventSummary } from "@/schemas/event";
import type { IssuedTicket, TicketListItem, TicketWithQrCode } from "@/schemas/ticket";
import type { User } from "@/schemas/user";
import { getCurrentUserService } from "@/services/auth";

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

// ── Mutations ──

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
