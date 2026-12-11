import {
  ArrowUpRightIcon,
  CalendarDaysIcon,
  CheckIcon,
  CircleAlertIcon,
  Clock3Icon,
  MapPinIcon,
  RotateCcwIcon,
  TicketCheckIcon,
  TimerOffIcon,
} from "lucide-react";
import Link from "next/link";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { OrderStatus } from "@/constants/order";
import { cn, formatEventDateTime, formatPrice } from "@/lib/utils";
import type { OrderDetail } from "@/schemas/order";

import CancelOrderButton from "./cancel-order-button";
import CheckoutButton from "./checkout-button";
import HoldCountdown from "./hold-countdown";

const STATUS_LABELS: Record<OrderStatus, string> = {
  pending: "Ödeme bekleniyor",
  paid: "Ödendi",
  expired: "Süresi doldu",
  cancelled: "İptal edildi",
  refunded: "İade edildi",
};

const STATUS_CLASSES: Record<OrderStatus, string> = {
  pending: "border-primary/35 bg-transparent text-primary",
  paid: "border-primary bg-primary text-primary-foreground",
  expired: "border-border bg-secondary text-secondary-foreground",
  cancelled: "border-border bg-secondary text-secondary-foreground",
  refunded: "border-border bg-secondary text-secondary-foreground",
};

interface OrderSummaryProps {
  order: OrderDetail;
}

export default function OrderSummary({ order }: OrderSummaryProps) {
  const { event } = order;
  const eventPath = `/events/${event.slug}`;
  const lastPaymentStatus = order.payments[0]?.status;
  const isHoldOver = order.status === "expired" || order.status === "cancelled";

  return (
    <article className="flex flex-col gap-6 rounded-3xl border bg-card p-5 shadow-sm sm:gap-7 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-xs font-semibold tracking-[0.12em] text-muted-foreground uppercase">
          Sipariş özeti
        </p>
        <Badge variant="outline" className={cn("h-6 px-2.5", STATUS_CLASSES[order.status])}>
          {STATUS_LABELS[order.status]}
        </Badge>
      </div>

      {order.status === "paid" && (
        <section
          role="status"
          className="flex items-center gap-4 rounded-2xl bg-primary p-5 text-primary-foreground sm:p-6"
        >
          <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary-foreground/15">
            <CheckIcon aria-hidden className="size-6" />
          </span>
          <div className="flex flex-col gap-1">
            <h2 className="font-serif text-2xl font-semibold">Siparişiniz onaylandı</h2>
            <p className="text-sm leading-relaxed text-primary-foreground/85">
              Biletleriniz aşağıda ve e-postanızda.
            </p>
          </div>
        </section>
      )}
      {order.status === "expired" && (
        <Alert role="status">
          <TimerOffIcon aria-hidden />
          <AlertTitle>Ayırma süresi doldu</AlertTitle>
          <AlertDescription>Biletler yeniden satışa açıldı.</AlertDescription>
        </Alert>
      )}
      {isHoldOver && lastPaymentStatus === "refunded" && (
        <Alert role="status">
          <RotateCcwIcon aria-hidden />
          <AlertTitle>Ödemeniz iade edildi</AlertTitle>
          <AlertDescription>
            Ödeme, biletler artık size ayrılmamışken tamamlandığı için iptal edildi. Tutar kartınıza
            yansımaz.
          </AlertDescription>
        </Alert>
      )}
      {order.status === "pending" && lastPaymentStatus === "failed" && (
        <Alert variant="destructive">
          <CircleAlertIcon aria-hidden />
          <AlertTitle>Ödeme tamamlanamadı</AlertTitle>
          <AlertDescription>
            Kartınızdan para çekilmedi. Süre dolmadan tekrar deneyebilirsiniz.
          </AlertDescription>
        </Alert>
      )}

      <div className="flex flex-col gap-4 rounded-2xl bg-secondary/65 p-5 sm:p-6">
        <div className="flex flex-col gap-1">
          <span className="text-xs font-semibold tracking-[0.12em] text-muted-foreground uppercase">
            Etkinlik
          </span>
          <Link
            href={eventPath}
            className="max-w-2xl rounded-sm font-serif text-2xl leading-tight font-medium wrap-break-word underline decoration-border underline-offset-4 transition-colors hover:text-primary sm:text-3xl"
          >
            {event.title}
          </Link>
        </div>
        <ul className="flex flex-col gap-3 text-sm leading-relaxed text-muted-foreground sm:flex-row sm:flex-wrap sm:gap-x-7">
          <li className="flex items-start gap-2.5">
            <CalendarDaysIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
            <time dateTime={event.startsAt.toISOString()}>
              {formatEventDateTime(event.startsAt)}
            </time>
          </li>
          {event.venue && (
            <li className="flex items-start gap-2.5">
              <MapPinIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
              <span className="wrap-break-word">{event.venue}</span>
            </li>
          )}
        </ul>
      </div>

      <section className="flex flex-col gap-4">
        <div className="flex items-center gap-2">
          <TicketCheckIcon aria-hidden className="size-5 text-primary" />
          <h2 className="font-serif text-2xl font-medium">Biletler</h2>
        </div>
        <ul className="flex flex-col divide-y border-y">
          {order.items.map((item) => (
            <li key={item.id} className="flex items-center justify-between gap-4 py-4">
              <span className="min-w-0 text-sm font-medium wrap-break-word sm:text-base">
                <span className="tabular-nums">{item.quantity} ×</span> {item.ticketType.name}
              </span>
              <span className="shrink-0 text-sm font-medium tabular-nums sm:text-base">
                {item.unitPrice === 0 ? "Ücretsiz" : formatPrice(item.quantity * item.unitPrice)}
              </span>
            </li>
          ))}
        </ul>
        <div className="flex items-center justify-between gap-4">
          <span className="font-medium">Toplam</span>
          <span className="text-lg font-semibold tabular-nums">
            {order.total === 0 ? "Ücretsiz" : formatPrice(order.total)}
          </span>
        </div>
      </section>

      {order.status === "pending" && (
        <>
          <div
            role="status"
            className="flex items-start gap-4 rounded-2xl border bg-accent/55 p-4 sm:p-5"
          >
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-background text-primary">
              <Clock3Icon aria-hidden />
            </span>
            <div className="flex min-w-0 flex-col gap-1">
              <p className="font-medium">
                Biletleriniz{" "}
                <span className="font-semibold">
                  <HoldCountdown expiresAt={order.expiresAt} />
                </span>{" "}
                boyunca ayrıldı
              </p>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Süre dolmadan ödemeyi tamamlamazsanız biletler yeniden satışa açılır.
              </p>
            </div>
          </div>
          <div className="flex flex-col-reverse gap-3 border-t pt-5 sm:flex-row sm:justify-end">
            <CancelOrderButton orderId={order.id} />
            <CheckoutButton orderId={order.id} total={order.total} />
          </div>
        </>
      )}

      {isHoldOver && (
        <Button
          size="lg"
          className="h-12 px-6 text-base sm:self-end"
          nativeButton={false}
          render={<Link href={eventPath} />}
        >
          Yeniden bilet seç
          <ArrowUpRightIcon aria-hidden data-icon="inline-end" />
        </Button>
      )}
    </article>
  );
}
