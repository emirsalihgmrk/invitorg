import { ArrowUpRightIcon } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getCurrentUserService } from "@/services/auth";

import SignOutButton from "./sign-out-button";

export default async function HeaderAccount() {
  const user = await getCurrentUserService();

  if (!user) {
    return (
      <Button variant="ghost" size="sm" nativeButton={false} render={<Link href="/login" />}>
        Giriş yap
        <ArrowUpRightIcon aria-hidden data-icon="inline-end" />
      </Button>
    );
  }

  return (
    <div className="flex min-w-0 items-center gap-2 sm:gap-4">
      <span className="hidden truncate text-sm text-muted-foreground sm:block">
        {user.name || user.email}
      </span>
      <Button variant="ghost" size="sm" nativeButton={false} render={<Link href="/tickets" />}>
        Biletlerim
      </Button>
      <Button variant="ghost" size="sm" nativeButton={false} render={<Link href="/dashboard" />}>
        Panel
      </Button>
      <SignOutButton />
    </div>
  );
}

export function HeaderAccountFallback() {
  return <Skeleton className="h-7 w-24" />;
}
