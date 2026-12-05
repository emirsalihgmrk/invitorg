import { CalendarDaysIcon, MapPinIcon } from "lucide-react";

import { formatEventDateTime } from "@/lib/utils";
import type { EventDetail } from "@/schemas/event";

interface EventHeroProps {
  event: EventDetail;
}

export default function EventHero({ event }: EventHeroProps) {
  return (
    <header className="flex flex-col gap-7">
      <div className="flex flex-col gap-5">
        <p className="text-xs font-semibold tracking-[0.18em] text-primary uppercase">
          Bir araya gelmek için güzel bir neden
        </p>
        <h1 className="max-w-3xl font-serif text-4xl leading-tight font-medium text-balance wrap-break-word sm:text-5xl lg:text-6xl">
          {event.title}
        </h1>
        <ul className="flex flex-col gap-3 text-sm leading-relaxed sm:flex-row sm:flex-wrap sm:gap-x-6">
          <li className="flex items-start gap-3">
            <CalendarDaysIcon aria-hidden className="mt-0.5 size-5 shrink-0 text-primary" />
            <time dateTime={event.startsAt.toISOString()}>
              {formatEventDateTime(event.startsAt)}
            </time>
          </li>
          {event.venue && (
            <li className="flex items-start gap-3">
              <MapPinIcon aria-hidden className="mt-0.5 size-5 shrink-0 text-primary" />
              <span className="wrap-break-word">{event.venue}</span>
            </li>
          )}
        </ul>
      </div>
      {event.description && (
        <div className="flex flex-col gap-3 border-t pt-6">
          <h2 className="font-serif text-2xl font-medium">Etkinlik hakkında</h2>
          <p className="leading-relaxed wrap-break-word whitespace-pre-line text-muted-foreground">
            {event.description}
          </p>
        </div>
      )}
    </header>
  );
}
