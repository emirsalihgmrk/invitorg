import { Suspense } from "react";

import EditEventForm, { EditEventFormFallback } from "./_components/edit-event-form";

export const metadata = { title: "Etkinliği düzenle · Invitorg" };

export default function Page({ params }: PageProps<"/dashboard/events/[eventId]/edit">) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-7 px-5 pt-8 pb-16 sm:gap-9 sm:px-8 sm:pt-12">
      <div className="flex flex-col gap-2">
        <p className="text-xs font-semibold tracking-[0.2em] text-primary uppercase">
          Etkinlik yönetimi
        </p>
        <h1 className="font-serif text-4xl font-medium tracking-tight sm:text-5xl">
          Etkinliği düzenle
        </h1>
      </div>
      <Suspense fallback={<EditEventFormFallback />}>
        <EditEventForm params={params} />
      </Suspense>
    </main>
  );
}
