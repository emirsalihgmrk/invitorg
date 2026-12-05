import { ArrowLeftIcon } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import Content, { ContentFallback } from "./content";

export const metadata = { title: "Etkinlik · Invitorg" };

export default function Page({ params }: PageProps<"/dashboard/events/[eventId]">) {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-5 pt-8 pb-20 sm:gap-10 sm:px-8 sm:pt-10">
      <Link
        href="/dashboard"
        className="inline-flex w-fit items-center gap-2 rounded-sm text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeftIcon aria-hidden className="size-4" />
        Etkinliklerime dön
      </Link>
      <Suspense fallback={<ContentFallback />}>
        <Content params={params} />
      </Suspense>
    </main>
  );
}
