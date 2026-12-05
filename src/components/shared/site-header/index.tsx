import Link from "next/link";
import { Suspense } from "react";

import HeaderAccount, { HeaderAccountFallback } from "./header-account";

export default function SiteHeader() {
  return (
    <header className="border-b border-border/70">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
        <Link
          href="/"
          aria-label="Invitorg ana sayfa"
          className="rounded-sm font-serif text-2xl font-semibold tracking-tight"
        >
          Invitorg<span className="text-primary">.</span>
        </Link>
        <Suspense fallback={<HeaderAccountFallback />}>
          <HeaderAccount />
        </Suspense>
      </div>
    </header>
  );
}
