import { PlusIcon } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { Button } from "@/components/ui/button";

import EventList, { EventListFallback } from "./_components/event-list";
import Greeting, { GreetingFallback } from "./_components/greeting";

export const metadata = { title: "Panel · Invitorg" };

export default function Page() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-12 px-5 pt-12 pb-20 sm:gap-16 sm:px-8 sm:pt-16">
      <Suspense fallback={<GreetingFallback />}>
        <Greeting />
      </Suspense>
      <section className="flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-serif text-3xl font-medium tracking-tight sm:text-4xl">
              Etkinliklerim
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">Buluşmalarını buradan yönet.</p>
          </div>
          <Button size="lg" nativeButton={false} render={<Link href="/dashboard/events/new" />}>
            <PlusIcon aria-hidden data-icon="inline-start" />
            Yeni etkinlik
          </Button>
        </div>
        <Suspense fallback={<EventListFallback />}>
          <EventList />
        </Suspense>
      </section>
    </main>
  );
}
