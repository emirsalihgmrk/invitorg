import { IdCardIcon } from "lucide-react";

import { isEventEditable } from "@/constants/event";
import type { EventWithStaff } from "@/schemas/event";

import AddStaffForm from "./add-staff-form";
import RemoveStaffButton from "./remove-staff-button";

interface EventStaffProps {
  event: EventWithStaff;
}

export default function EventStaff({ event }: EventStaffProps) {
  return (
    <section className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <h2 className="font-serif text-3xl font-medium tracking-tight sm:text-4xl">Görevliler</h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Görevliler girişte misafirlerin QR biletlerini okutur ve doluluğu görür; etkinliği
          düzenleyemez.
        </p>
      </div>
      {isEventEditable(event.status) && <AddStaffForm eventId={event.id} />}
      {event.staff.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl border border-dashed bg-card px-6 py-10 text-center">
          <span className="mb-4 flex size-12 items-center justify-center rounded-full bg-secondary text-primary">
            <IdCardIcon aria-hidden className="size-5" />
          </span>
          <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
            Henüz görevli yok. Girişte QR biletleri kendiniz de okutabilirsiniz.
          </p>
        </div>
      ) : (
        <ul className="flex flex-col divide-y rounded-2xl border bg-card">
          {event.staff.map((member) => (
            <li
              key={member.userId}
              className="flex items-center justify-between gap-4 px-4 py-4 sm:px-5"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary text-primary">
                  <IdCardIcon aria-hidden className="size-4" />
                </span>
                <div className="flex min-w-0 flex-col gap-1">
                  <p className="font-semibold wrap-break-word">{member.user.name || "—"}</p>
                  <p className="text-sm break-all text-muted-foreground">{member.user.email}</p>
                </div>
              </div>
              <RemoveStaffButton eventId={event.id} member={member} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
