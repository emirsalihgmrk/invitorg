import type { Metadata } from "next";
import { Suspense } from "react";

import Content, { ContentFallback } from "./content";

export const metadata: Metadata = { title: "Sipariş · Invitorg", robots: { index: false } };

export default function Page({ params }: PageProps<"/orders/[orderId]">) {
  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-5 py-8 sm:px-8 sm:py-10">
      <div className="flex flex-col gap-2">
        <p className="text-xs font-semibold tracking-[0.14em] text-primary uppercase">
          Bilet ayırma
        </p>
        <h1 className="font-serif text-4xl font-medium tracking-tight sm:text-5xl">Siparişiniz</h1>
        <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
          Etkinlik ve bilet bilgilerinizi gözden geçirin.
        </p>
      </div>
      <Suspense fallback={<ContentFallback />}>
        <Content params={params} />
      </Suspense>
    </main>
  );
}
