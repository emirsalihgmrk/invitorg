import { Suspense } from "react";

import Content, { ContentFallback } from "./content";

export const metadata = { title: "Giriş · Invitorg" };

export default function Page({ params }: PageProps<"/dashboard/events/[eventId]/check-in">) {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 px-4 pt-6 pb-16 sm:px-8 sm:pt-10">
      <Suspense fallback={<ContentFallback />}>
        <Content params={params} />
      </Suspense>
    </main>
  );
}
