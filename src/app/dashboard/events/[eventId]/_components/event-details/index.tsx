import {
  ArrowUpRightIcon,
  CalendarDaysIcon,
  Clock3Icon,
  LockKeyholeIcon,
  MapPinIcon,
  PencilIcon,
  ScanQrCodeIcon,
  Share2Icon,
  UsersIcon,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  canChangeEventStatus,
  isEventDeletable,
  isEventEditable,
  isEventVisible,
} from "@/constants/event";
import { cn, formatEventDate, formatEventTime } from "@/lib/utils";
import type { EventDetail } from "@/schemas/event";

import ChangeEventStatusButton from "./change-event-status-button";
import CopyLinkButton from "./copy-link-button";
import DeleteEventButton from "./delete-event-button";
import EventStatusBadge from "../../../../_components/event-status-badge";

interface EventDetailsProps {
  event: EventDetail;
  // Only the host gets the status, edit and delete controls.
  canManage: boolean;
  // Check-in is open and the user may scan tickets.
  canCheckIn: boolean;
}

export default function EventDetails({ event, canManage, canCheckIn }: EventDetailsProps) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-5 rounded-2xl border bg-card p-5 sm:p-7">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex min-w-0 flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <EventStatusBadge status={event.status} />
              {event.isPrivate && (
                <Badge variant="secondary" className="h-6 px-2.5">
                  <LockKeyholeIcon aria-hidden />
                  Özel
                </Badge>
              )}
            </div>
            <h1 className="max-w-3xl font-serif text-3xl leading-tight font-medium tracking-tight text-balance wrap-break-word sm:text-4xl">
              {event.title}
            </h1>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            {canCheckIn && (
              <Button
                nativeButton={false}
                render={<Link href={`/dashboard/events/${event.id}/check-in`} />}
              >
                <ScanQrCodeIcon aria-hidden data-icon="inline-start" />
                Girişi başlat
              </Button>
            )}
            {canManage && (
              <>
                {canChangeEventStatus(event.status, "published") && (
                  <ChangeEventStatusButton eventId={event.id} status="published" />
                )}
                {isEventEditable(event.status) && (
                  <Button
                    variant="outline"
                    nativeButton={false}
                    render={<Link href={`/dashboard/events/${event.id}/edit`} />}
                  >
                    <PencilIcon aria-hidden data-icon="inline-start" />
                    Düzenle
                  </Button>
                )}
                {isEventDeletable(event.status) && (
                  <DeleteEventButton eventId={event.id} eventTitle={event.title} />
                )}
                {canChangeEventStatus(event.status, "cancelled") && (
                  <ChangeEventStatusButton eventId={event.id} status="cancelled" />
                )}
              </>
            )}
          </div>
        </div>
        <dl className="grid gap-5 border-t pt-5 sm:grid-cols-2">
          <Detail label="Tarih" Icon={CalendarDaysIcon}>
            {formatEventDate(event.startsAt)}
          </Detail>
          <Detail label="Saat" Icon={Clock3Icon}>
            {formatEventTime(event.startsAt)}
          </Detail>
          <Detail label="Kontenjan" Icon={UsersIcon}>
            {event.capacity} kişi
          </Detail>
          <Detail label="Mekân" Icon={MapPinIcon}>
            {event.venue}
          </Detail>
          <Detail label="Görünürlük" Icon={Share2Icon}>
            {event.isPrivate ? "Yalnızca linke sahip olanlar" : "Herkese açık"}
          </Detail>
          <Detail label="Açıklama" isWide>
            {event.description}
          </Detail>
          <Detail label="İptal ve iade politikası" isWide>
            {event.refundPolicy}
          </Detail>
        </dl>
      </div>
      <EventLink event={event} />
    </div>
  );
}

interface EventLinkProps {
  event: EventDetail;
}

function EventLink({ event }: EventLinkProps) {
  const path = `/events/${event.slug}`;
  const isVisible = isEventVisible(event.status);

  return (
    <section className="flex flex-col gap-5 rounded-2xl border border-primary/20 bg-secondary/70 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
      <div className="flex min-w-0 flex-col gap-2">
        <div className="flex items-center gap-2 text-primary">
          <Share2Icon aria-hidden className="size-4" />
          <h2 className="text-sm font-semibold">Etkinlik sayfası</h2>
        </div>
        <p className="font-mono text-sm break-all">{path}</p>
        {!isVisible && (
          <p className="text-sm leading-relaxed text-muted-foreground">
            Yayınladığınızda bu linki misafirlerle paylaşabilirsiniz.
          </p>
        )}
      </div>
      <div className="flex shrink-0 flex-wrap gap-2">
        {isVisible && <CopyLinkButton path={path} />}
        <Button
          variant={isVisible ? "default" : "outline"}
          nativeButton={false}
          render={<Link href={path} />}
        >
          <ArrowUpRightIcon aria-hidden data-icon="inline-start" />
          {isVisible ? "Sayfayı aç" : "Önizle"}
        </Button>
      </div>
    </section>
  );
}

interface DetailProps {
  label: string;
  Icon?: LucideIcon;
  // Spans both columns, for longer free text.
  isWide?: boolean;
  children: ReactNode;
}

function Detail({ label, Icon, isWide = false, children }: DetailProps) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-2", isWide && "sm:col-span-2")}>
      <dt className="text-xs font-semibold tracking-[0.12em] text-muted-foreground uppercase">
        {label}
      </dt>
      <dd className="flex items-start gap-2 text-sm leading-relaxed">
        {Icon && <Icon aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />}
        <span className="wrap-break-word whitespace-pre-line">{children || "—"}</span>
      </dd>
    </div>
  );
}
