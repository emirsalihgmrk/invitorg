import { Suspense } from "react";

import LoginForm, { LoginFormFallback } from "./_components/login-form";
import LoginIntro from "./_components/login-intro";

export const metadata = { title: "Giriş yap · Invitorg" };

export default function Page({ searchParams }: PageProps<"/login">) {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 items-center justify-center px-5 py-12 sm:px-8 lg:justify-between lg:gap-16">
      <LoginIntro />
      <Suspense fallback={<LoginFormFallback />}>
        <LoginForm searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
