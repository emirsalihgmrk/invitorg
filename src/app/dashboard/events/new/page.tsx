import { ArrowLeftIcon } from "lucide-react";
import Link from "next/link";

import EventForm from "../_components/event-form";

export const metadata = { title: "Yeni etkinlik · Invitorg" };

export default function Page() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-7 px-5 pt-8 pb-16 sm:gap-9 sm:px-8 sm:pt-12">
      <div className="flex flex-col gap-4">
        <Link
          href="/dashboard"
          className="inline-flex w-fit items-center gap-2 rounded-sm text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeftIcon aria-hidden className="size-4" />
          Etkinliklerime dön
        </Link>
        <div className="flex flex-col gap-2">
          <p className="text-xs font-semibold tracking-[0.2em] text-primary uppercase">
            Etkinlik yönetimi
          </p>
          <h1 className="font-serif text-4xl font-medium tracking-tight sm:text-5xl">
            Yeni etkinlik
          </h1>
          <p className="max-w-xl text-sm leading-relaxed text-muted-foreground">
            Etkinlik taslak olarak kaydedilir. Bilet türlerini ekledikten sonra yayınlayabilirsiniz.
          </p>
        </div>
      </div>
      <EventForm />
    </main>
  );
}
