import { redirect } from "next/navigation";

import { Skeleton } from "@/components/ui/skeleton";
import { getCurrentUserService } from "@/services/auth";

export default async function Greeting() {
  const user = await getCurrentUserService();
  if (!user) redirect("/login?next=/dashboard");

  return (
    <div className="flex flex-col gap-2">
      <p className="text-xs font-semibold tracking-[0.2em] text-primary uppercase">Host paneli</p>
      <h1 className="font-serif text-4xl font-medium tracking-tight text-balance wrap-break-word sm:text-5xl">
        Merhaba, {user.name || user.email}
      </h1>
      <p className="text-sm text-muted-foreground">{user.email}</p>
    </div>
  );
}

export function GreetingFallback() {
  return (
    <div className="flex flex-col gap-3">
      <Skeleton className="h-3 w-24" />
      <Skeleton className="h-12 w-72 max-w-full" />
      <Skeleton className="h-4 w-48" />
    </div>
  );
}
