import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Img,
  Preview,
  Section,
  Text,
} from "react-email";

import { formatEventDateTime } from "@/lib/utils";
import type { EventSummary } from "@/schemas/event";
import type { IssuedTicket } from "@/schemas/ticket";

// Hex approximations of the site's theme tokens: email clients have no oklch.
const COLORS = {
  background: "#f9f5ee",
  card: "#fefcf9",
  foreground: "#2e221c",
  muted: "#6e5f56",
  primary: "#9a4a33",
  primaryForeground: "#fdfaf5",
  secondary: "#efe8dc",
  border: "#ddd3c4",
};

const FONT = "-apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

interface TicketsEmailProps {
  name: string;
  event: EventSummary;
  orderUrl: string;
  // `imageSrc` is the QR code: `cid:` in a sent email.
  tickets: (IssuedTicket & { imageSrc: string })[];
}

export default function TicketsEmail({ name, event, orderUrl, tickets }: TicketsEmailProps) {
  return (
    <Html lang="tr">
      <Head />
      <Preview>{`${event.title} için biletleriniz hazır`}</Preview>
      <Body style={{ margin: 0, backgroundColor: COLORS.background, fontFamily: FONT }}>
        <Container style={{ maxWidth: 560, margin: "0 auto", padding: "32px 16px" }}>
          <Text style={{ margin: 0, color: COLORS.primary, fontSize: 18, fontWeight: 700 }}>
            Invitorg
          </Text>

          <Section
            style={{
              marginTop: 16,
              padding: 24,
              backgroundColor: COLORS.card,
              border: `1px solid ${COLORS.border}`,
              borderRadius: 16,
            }}
          >
            <Text style={{ margin: 0, color: COLORS.foreground, fontSize: 16 }}>
              {name ? `Merhaba ${name},` : "Merhaba,"}
            </Text>
            <Text style={{ margin: "8px 0 0", color: COLORS.foreground, fontSize: 16 }}>
              Siparişiniz onaylandı. Biletleriniz aşağıda.
            </Text>

            <Section
              style={{
                marginTop: 20,
                padding: 16,
                backgroundColor: COLORS.secondary,
                borderRadius: 12,
              }}
            >
              <Heading
                as="h1"
                style={{ margin: 0, color: COLORS.foreground, fontSize: 22, lineHeight: "28px" }}
              >
                {event.title}
              </Heading>
              <Text style={{ margin: "8px 0 0", color: COLORS.muted, fontSize: 14 }}>
                {formatEventDateTime(event.startsAt)}
              </Text>
              {event.venue && (
                <Text style={{ margin: "4px 0 0", color: COLORS.muted, fontSize: 14 }}>
                  {event.venue}
                </Text>
              )}
            </Section>

            {tickets.map((ticket, index) => (
              <Section
                key={ticket.qrToken}
                style={{
                  marginTop: 16,
                  padding: 20,
                  border: `1px solid ${COLORS.border}`,
                  borderRadius: 12,
                  textAlign: "center",
                }}
              >
                <Text style={{ margin: 0, color: COLORS.muted, fontSize: 13 }}>
                  Bilet {index + 1}/{tickets.length}
                </Text>
                <Text
                  style={{
                    margin: "4px 0 0",
                    color: COLORS.foreground,
                    fontSize: 16,
                    fontWeight: 600,
                  }}
                >
                  {ticket.ticketType.name}
                </Text>
                <Text style={{ margin: "2px 0 0", color: COLORS.muted, fontSize: 14 }}>
                  {ticket.holderName}
                </Text>
                <Img
                  src={ticket.imageSrc}
                  alt={`Bilet ${index + 1} QR kodu`}
                  width={200}
                  height={200}
                  style={{ margin: "16px auto 0" }}
                />
                <Text
                  style={{
                    margin: "8px 0 0",
                    color: COLORS.foreground,
                    fontSize: 15,
                    fontFamily: "'Courier New', monospace",
                    letterSpacing: 2,
                  }}
                >
                  {ticket.qrToken}
                </Text>
              </Section>
            ))}

            <Text style={{ margin: "20px 0 0", color: COLORS.muted, fontSize: 14 }}>
              Girişte QR kodunu gösterin. Her kod yalnızca bir kez okutulabilir, kimseyle
              paylaşmayın.
            </Text>

            <Button
              href={orderUrl}
              style={{
                marginTop: 20,
                padding: "12px 20px",
                backgroundColor: COLORS.primary,
                color: COLORS.primaryForeground,
                borderRadius: 10,
                fontSize: 15,
                fontWeight: 600,
              }}
            >
              Siparişi görüntüle
            </Button>
          </Section>

          <Hr style={{ margin: "24px 0 12px", borderColor: COLORS.border }} />
          <Text style={{ margin: 0, color: COLORS.muted, fontSize: 12 }}>
            Bu e-posta Invitorg üzerinden aldığınız biletler için gönderildi.
          </Text>
        </Container>
      </Body>
    </Html>
  );
}

// Sample data for `pnpm email`. `cid:` images do not load there.
TicketsEmail.PreviewProps = {
  name: "Ayşe",
  event: {
    title: "Sonbahar sofrası",
    venue: "Moda, Kadıköy",
    startsAt: new Date("2026-12-20T16:30:00Z"),
  },
  orderUrl: "http://localhost:3000/orders/00000000-0000-0000-0000-000000000000",
  tickets: [
    {
      ticketTypeId: "00000000-0000-0000-0000-000000000001",
      holderName: "Ayşe Yılmaz",
      qrToken: "k7m2p9q4r8s3t6v5",
      ticketType: { name: "Standart" },
      imageSrc: "cid:qr-1",
    },
  ],
} satisfies TicketsEmailProps;
