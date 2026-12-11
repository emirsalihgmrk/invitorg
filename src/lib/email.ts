import "server-only";

import { Resend } from "resend";

import { env } from "@/env";

const resend = env.RESEND_API_KEY ? new Resend(env.RESEND_API_KEY) : null;

// Shown inline where the HTML refers to it as `cid:<contentId>`.
interface EmailAttachment {
  filename: string;
  content: Buffer;
  contentId: string;
}

interface SendEmailInput {
  to: string;
  subject: string;
  text: string;
  html?: string;
  attachments?: EmailAttachment[];
}

export async function sendEmail({
  to,
  subject,
  text,
  html,
  attachments,
}: SendEmailInput): Promise<void> {
  // Without an API key (local development) the email is printed instead.
  if (!resend) {
    const extra = attachments?.length ? `\n(+${attachments.length} inline attachment)` : "";
    console.info(`\n[email] To: ${to}\nSubject: ${subject}\n${text}${extra}\n`);
    return;
  }

  const { error } = await resend.emails.send({
    from: env.EMAIL_FROM,
    to,
    subject,
    text,
    html,
    attachments,
  });
  if (error) throw new Error(`Email could not be sent: ${error.message}`);
}
