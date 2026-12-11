import type { Metadata } from "next";
import { Suspense } from "react";

import TicketList, { TicketListFallback } from "./_components/ticket-list";

export const metadata: Metadata = { title: "Biletlerim · Invitorg", robots: { index: false } };

export default function Page() {
  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-8 px-5 py-8 sm:px-8 sm:py-10">
      <div className="flex flex-col gap-2">
        <p className="text-xs font-semibold tracking-[0.14em] text-primary uppercase">Biletler</p>
        <h1 className="font-serif text-4xl font-medium tracking-tight sm:text-5xl">Biletlerim</h1>
        <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
          Girişte QR kodunuzu gösterin.
        </p>
      </div>
      <Suspense fallback={<TicketListFallback />}>
        <TicketList />
      </Suspense>
    </main>
  );
}
