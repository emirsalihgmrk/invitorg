import Link from "next/link";

import { Button } from "@/components/ui/button";

export default function CallToAction() {
  return (
    <section className="border-t bg-secondary/50">
      <div className="mx-auto flex max-w-6xl flex-col gap-5 px-5 py-12 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <div>
          <h2 className="font-serif text-3xl font-medium">Bir sonraki buluşmanı planla.</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Davetin için gereken her şey tek yerde.
          </p>
        </div>
        <Button
          size="lg"
          className="h-11 px-5"
          nativeButton={false}
          render={<Link href="/dashboard/events/new" />}
        >
          Etkinlik oluştur
        </Button>
      </div>
    </section>
  );
}
