import { createElement } from "react";
import { render, toPlainText } from "react-email";

import TicketsEmail from "@/emails/tickets-email";
import { sendEmail } from "@/lib/email";
import { createQrCodeImage } from "@/lib/qr";
import type { EventSummary } from "@/schemas/event";
import type { IssuedTicket } from "@/schemas/ticket";
import type { User } from "@/schemas/user";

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
