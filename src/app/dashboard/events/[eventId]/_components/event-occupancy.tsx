import { TicketIcon } from "lucide-react";

import AutoRefresh from "@/components/shared/auto-refresh";
import type { EventOccupancy as EventOccupancyData } from "@/schemas/ticket";

// Often enough to feel live at the door, rarely enough to stay cheap.
const REFRESH_INTERVAL_MS = 10_000;

interface EventOccupancyProps {
  occupancy: EventOccupancyData;
  // Tickets are sold or scanned right now, so the numbers keep refreshing.
  isLive: boolean;
}

export default function EventOccupancy({ occupancy, isLive }: EventOccupancyProps) {
  return (
    <section className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-2">
          <h2 className="font-serif text-3xl font-medium tracking-tight sm:text-4xl">Doluluk</h2>
          <p className="text-sm text-muted-foreground">Satılan biletler ve girişte okutulanlar.</p>
        </div>
        {isLive && (
          <span className="inline-flex items-center gap-2 text-xs font-medium text-muted-foreground">
            <span aria-hidden className="size-2 animate-pulse rounded-full bg-success" />
            Canlı
            <AutoRefresh intervalMs={REFRESH_INTERVAL_MS} />
          </span>
        )}
      </div>
      <div className="grid gap-4 rounded-2xl border bg-card p-5 sm:grid-cols-2 sm:p-6">
        <Meter
          label="Satılan"
          value={occupancy.sold}
          max={occupancy.capacity}
          unit="kişilik kontenjan"
        />
        <Meter label="Giriş yapan" value={occupancy.checkedIn} max={occupancy.sold} unit="bilet" />
      </div>
      {occupancy.ticketTypes.length > 0 && (
        <ul className="flex flex-col divide-y rounded-2xl border bg-card">
          {occupancy.ticketTypes.map((ticketType) => (
            <li
              key={ticketType.id}
              className="flex items-center justify-between gap-4 px-4 py-4 sm:px-5"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary text-primary">
                  <TicketIcon aria-hidden className="size-4" />
                </span>
                <p className="font-semibold wrap-break-word">{ticketType.name}</p>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1 text-sm">
                <span>
                  {ticketType.sold}/{ticketType.quota} satıldı
                </span>
                <span className="text-muted-foreground">{ticketType.checkedIn} giriş</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

interface MeterProps {
  label: string;
  value: number;
  max: number;
  unit: string;
}

function Meter({ label, value, max, unit }: MeterProps) {
  const percent = max > 0 ? Math.min((value / max) * 100, 100) : 0;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-xs font-semibold tracking-[0.12em] text-muted-foreground uppercase">
          {label}
        </span>
        <span className="text-sm text-muted-foreground">
          <span className="font-serif text-2xl font-medium text-foreground">{value}</span> / {max}{" "}
          {unit}
        </span>
      </div>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={value}
        className="h-2 overflow-hidden rounded-full bg-muted"
      >
        <div
          className="h-full rounded-full bg-primary transition-[width]"
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
