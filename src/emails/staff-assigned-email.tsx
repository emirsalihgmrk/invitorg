import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Preview,
  Section,
  Text,
} from "react-email";

import { formatEventDateTime } from "@/lib/utils";
import type { EventSummary } from "@/schemas/event";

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

interface StaffAssignedEmailProps {
  name: string;
  hostName: string;
  event: EventSummary;
  eventUrl: string;
}

export default function StaffAssignedEmail({
  name,
  hostName,
  event,
  eventUrl,
}: StaffAssignedEmailProps) {
  return (
    <Html lang="tr">
      <Head />
      <Preview>{`${event.title} etkinliğinde görevlisiniz`}</Preview>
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
              {hostName} sizi bu etkinliğin giriş görevlisi olarak ekledi. Etkinlik günü
              misafirlerin QR biletlerini telefonunuzla okutabilirsiniz.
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

            <Button
              href={eventUrl}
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
              Etkinliği aç
            </Button>
          </Section>

          <Hr style={{ margin: "24px 0 12px", borderColor: COLORS.border }} />
          <Text style={{ margin: 0, color: COLORS.muted, fontSize: 12 }}>
            Bu e-posta, Invitorg’da bir etkinliğe görevli olarak eklendiğiniz için gönderildi.
          </Text>
        </Container>
      </Body>
    </Html>
  );
}

// Sample data for `pnpm email`.
StaffAssignedEmail.PreviewProps = {
  name: "Can",
  hostName: "Ayşe Yılmaz",
  event: {
    title: "Sonbahar sofrası",
    venue: "Moda, Kadıköy",
    startsAt: new Date("2026-12-20T16:30:00Z"),
  },
  eventUrl: "http://localhost:3000/dashboard/events/00000000-0000-0000-0000-000000000000",
} satisfies StaffAssignedEmailProps;
