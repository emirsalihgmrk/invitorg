import {
  ArrowDownIcon,
  ArrowRightIcon,
  CalendarDaysIcon,
  CheckIcon,
  TicketIcon,
  WalletCardsIcon,
} from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";

// The cells of the decorative QR code on the sample ticket.
const QR_CELLS = [true, false, true, true, true, false, false, true, true];

export default function LandingHero() {
  return (
    <section className="relative overflow-hidden">
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 pt-16 pb-20 sm:px-8 sm:pt-24 sm:pb-28 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16 lg:pt-28">
        <div className="max-w-2xl">
          <p className="mb-6 flex items-center gap-2 text-xs font-semibold tracking-[0.2em] text-primary uppercase">
            <span aria-hidden className="size-1.5 rounded-full bg-primary" />
            Küçük etkinlikler, güzel buluşmalar
          </p>
          <h1 className="font-serif text-5xl leading-[0.98] font-medium tracking-tight text-balance sm:text-6xl lg:text-7xl">
            Davet et. Bir araya gel.{" "}
            <span className="text-primary italic">Gerisini biz halledelim.</span>
          </h1>
          <p className="mt-7 max-w-lg leading-relaxed text-muted-foreground sm:text-lg">
            Küçük etkinlikler için davet, ödeme ve girişi tek yerde çöz.
          </p>
          <div className="mt-9 flex flex-col gap-3 min-[380px]:flex-row">
            <Button size="lg" nativeButton={false} render={<Link href="/login" />}>
              Giriş yap
              <ArrowRightIcon aria-hidden data-icon="inline-end" />
            </Button>
            <Button
              size="lg"
              variant="outline"
              nativeButton={false}
              render={<Link href="/dashboard" />}
            >
              Panele git
            </Button>
          </div>
          <a
            href="#nasil-calisir"
            className="mt-12 inline-flex items-center gap-2 rounded-sm text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            Nasıl çalışır?
            <ArrowDownIcon aria-hidden className="size-4" />
          </a>
        </div>
        <SampleInvitation />
      </div>
    </section>
  );
}

function SampleInvitation() {
  return (
    <div aria-hidden className="relative mx-auto w-full max-w-md">
      <div className="rounded-2xl border bg-card p-6 shadow-sm sm:p-8">
        <div className="flex items-start justify-between gap-4 border-b pb-6">
          <div>
            <p className="text-xs font-medium tracking-[0.16em] text-muted-foreground uppercase">
              Bir sonraki buluşma
            </p>
            <p className="mt-3 font-serif text-3xl font-medium">Pazar sofrası</p>
          </div>
          <span className="rounded-full bg-secondary p-3 text-primary">
            <CalendarDaysIcon className="size-5" />
          </span>
        </div>
        <div className="flex flex-col gap-4 py-6">
          <div className="flex items-center gap-4">
            <span className="flex size-10 items-center justify-center rounded-full bg-secondary text-primary">
              <TicketIcon className="size-4" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium">Arkadaş masası</p>
              <p className="text-sm text-muted-foreground">12 kişilik kontenjan</p>
            </div>
            <span className="text-sm font-medium">₺750</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="flex size-10 items-center justify-center rounded-full bg-secondary text-primary">
              <WalletCardsIcon className="size-4" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium">Ödeme</p>
              <p className="text-sm text-muted-foreground">Güvenli online bilet</p>
            </div>
            <CheckIcon className="size-4 text-primary" />
          </div>
        </div>
        <div className="flex items-center justify-between gap-3 rounded-xl bg-muted p-4">
          <div>
            <p className="text-sm font-medium">Biletin hazır</p>
            <p className="mt-1 text-xs text-muted-foreground">Girişte QR kodunu göster</p>
          </div>
          <div className="grid size-12 grid-cols-3 gap-0.5 rounded-md border bg-card p-1.5">
            {QR_CELLS.map((isFilled, index) => (
              <span key={index} className={isFilled ? "bg-foreground" : "bg-card"} />
            ))}
          </div>
        </div>
        <div className="mt-5 flex items-center justify-between gap-3 text-xs text-muted-foreground">
          <span>Paylaşıma hazır davet</span>
          <span className="font-mono">/events/pazar-sofrasi</span>
        </div>
      </div>
      <div className="absolute -bottom-5 -left-3 -z-10 size-24 rounded-full bg-accent sm:-left-6" />
    </div>
  );
}
