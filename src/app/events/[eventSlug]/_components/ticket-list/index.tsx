import Link from "next/link";
import type { ReactNode } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatPrice } from "@/lib/utils";
import type { EventDetail, TicketType } from "@/schemas/event";
import type { TicketTypeAvailability } from "@/schemas/order";
import { getTicketAvailabilityService } from "@/services/order";

import TicketPicker from "./ticket-picker";

interface TicketListProps {
  event: EventDetail;
  isSignedIn: boolean;
}

export default async function TicketList({ event, isSignedIn }: TicketListProps) {
  if (event.ticketTypes.length === 0) return null;

  const availability = await getTicketAvailabilityService(event.slug);

  return (
    <TicketCard>
      {availability && isSignedIn ? (
        <TicketPicker
          eventSlug={event.slug}
          ticketTypes={event.ticketTypes}
          availability={availability}
        />
      ) : (
        <>
          {/* Drafts, cancelled and completed events already explain this in EventNotice. */}
          {!availability && event.status === "published" && (
            <p className="rounded-xl bg-muted px-4 py-3 text-sm leading-relaxed text-muted-foreground">
              Etkinlik başladığı için bilet satışı kapandı.
            </p>
          )}
          <TicketRows ticketTypes={event.ticketTypes} availability={availability} />
          {/* Guests sign in first, so the order is placed under their account. */}
          {availability && (
            <Button
              size="lg"
              className="h-12 w-full text-base"
              nativeButton={false}
              render={<Link href={`/login?next=${encodeURIComponent(`/events/${event.slug}`)}`} />}
            >
              Bilet almak için giriş yapın
            </Button>
          )}
        </>
      )}
    </TicketCard>
  );
}

export function TicketListFallback() {
  return (
    <TicketCard>
      <div className="flex flex-col gap-4 py-3">
        {Array.from({ length: 3 }, (_, index) => (
          <div
            key={index}
            className="flex items-center justify-between gap-4 border-b pb-4 last:border-0"
          >
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-5 w-20" />
          </div>
        ))}
      </div>
    </TicketCard>
  );
}

interface TicketCardProps {
  children: ReactNode;
}

// Shared by the list and its fallback, so the card keeps its place while seats load.
function TicketCard({ children }: TicketCardProps) {
  return (
    <section className="flex flex-col gap-4 rounded-2xl border bg-card p-5 shadow-sm sm:p-6">
      <h2 className="font-serif text-3xl font-medium">Biletler</h2>
      {children}
    </section>
  );
}

interface TicketRowsProps {
  ticketTypes: TicketType[];
  // null when the event does not sell tickets.
  availability: TicketTypeAvailability[] | null;
}

function TicketRows({ ticketTypes, availability }: TicketRowsProps) {
  return (
    <ul className="flex flex-col divide-y">
      {ticketTypes.map((ticketType) => {
        const isSoldOut =
          availability?.find(({ ticketTypeId }) => ticketTypeId === ticketType.id)?.remaining === 0;
        return (
          <li key={ticketType.id} className="flex items-start justify-between gap-4 py-4">
            <span className="min-w-0 font-medium wrap-break-word">{ticketType.name}</span>
            <span className="flex shrink-0 flex-col items-end gap-2">
              <span className="font-semibold tabular-nums">
                {ticketType.price === 0 ? "Ücretsiz" : formatPrice(ticketType.price)}
              </span>
              {isSoldOut && <Badge variant="secondary">Tükendi</Badge>}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
