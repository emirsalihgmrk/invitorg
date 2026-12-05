import { TicketIcon } from "lucide-react";

import { areTicketTypesEditable } from "@/constants/event";
import { formatPrice } from "@/lib/utils";
import type { EventDetail } from "@/schemas/event";

import DeleteTicketTypeButton from "./delete-ticket-type-button";
import TicketTypeDialog from "./ticket-type-dialog";

interface TicketTypesProps {
  event: EventDetail;
}

export default function TicketTypes({ event }: TicketTypesProps) {
  const allocated = event.ticketTypes.reduce((sum, ticketType) => sum + ticketType.quota, 0);
  const remaining = event.capacity - allocated;
  const isEditable = areTicketTypesEditable(event.status);

  return (
    <section className="flex flex-col gap-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-2">
          <h2 className="font-serif text-3xl font-medium tracking-tight sm:text-4xl">
            Bilet türleri
          </h2>
          <p className="text-sm text-muted-foreground">
            {event.capacity} kişilik kontenjanın {allocated} kişisi dağıtıldı
          </p>
        </div>
        {isEditable && remaining > 0 && (
          <TicketTypeDialog eventId={event.id} maxQuota={remaining} />
        )}
      </div>
      <div className="flex flex-col gap-2">
        <div
          role="progressbar"
          aria-label="Dağıtılan kontenjan"
          aria-valuemin={0}
          aria-valuemax={event.capacity}
          aria-valuenow={allocated}
          className="h-2 overflow-hidden rounded-full bg-muted"
        >
          <div
            className="h-full rounded-full bg-primary transition-[width]"
            style={{ width: `${Math.min((allocated / event.capacity) * 100, 100)}%` }}
          />
        </div>
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>{allocated} kişi ayrıldı</span>
          <span>{remaining} kişi kaldı</span>
        </div>
      </div>
      {event.ticketTypes.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl border border-dashed bg-card px-6 py-10 text-center">
          <span className="mb-4 flex size-12 items-center justify-center rounded-full bg-secondary text-primary">
            <TicketIcon aria-hidden className="size-5" />
          </span>
          <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
            Henüz bilet türü yok. Misafirlerin bilet alabilmesi için en az bir bilet türü ekleyin.
          </p>
        </div>
      ) : (
        <ul className="flex flex-col divide-y rounded-2xl border bg-card">
          {event.ticketTypes.map((ticketType) => (
            <li
              key={ticketType.id}
              className="flex items-center justify-between gap-4 px-4 py-4 sm:px-5"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary text-primary">
                  <TicketIcon aria-hidden className="size-4" />
                </span>
                <div className="flex min-w-0 flex-col gap-1">
                  <p className="font-semibold wrap-break-word">{ticketType.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {ticketType.price === 0 ? "Ücretsiz" : formatPrice(ticketType.price)} ·{" "}
                    {ticketType.quota} kişi
                  </p>
                </div>
              </div>
              {isEditable && (
                <div className="flex shrink-0 gap-1">
                  <TicketTypeDialog
                    eventId={event.id}
                    maxQuota={remaining + ticketType.quota}
                    ticketType={ticketType}
                  />
                  <DeleteTicketTypeButton eventId={event.id} ticketType={ticketType} />
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      {!isEditable && (
        <p className="rounded-lg bg-muted/70 px-4 py-3 text-sm leading-relaxed text-muted-foreground">
          Bilet türleri yalnızca etkinlik taslak aşamasındayken değiştirilebilir.
        </p>
      )}
    </section>
  );
}
