import { ArrowLeftIcon } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";

interface StatusPageProps {
  code: string;
  title: string;
  description: string;
  href: string;
  actionLabel: string;
}

// The shared layout of the not-found and forbidden pages.
export default function StatusPage({
  code,
  title,
  description,
  href,
  actionLabel,
}: StatusPageProps) {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col items-center justify-center gap-6 px-5 py-16 text-center sm:px-8">
      <p className="font-mono text-sm tracking-[0.2em] text-primary">{code}</p>
      <div className="flex max-w-xl flex-col gap-3">
        <h1 className="font-serif text-4xl font-medium tracking-tight text-balance sm:text-5xl">
          {title}
        </h1>
        <p className="leading-relaxed text-pretty text-muted-foreground">{description}</p>
      </div>
      <Button size="lg" nativeButton={false} render={<Link href={href} />}>
        <ArrowLeftIcon aria-hidden data-icon="inline-start" />
        {actionLabel}
      </Button>
    </main>
  );
}
