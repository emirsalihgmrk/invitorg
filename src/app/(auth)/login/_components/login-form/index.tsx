"use client";

import { REGEXP_ONLY_DIGITS } from "input-otp";
import { ArrowLeftIcon, ArrowRightIcon, MailIcon } from "lucide-react";
import { use, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { authClient } from "@/lib/auth-client";

import GoogleIcon from "./google-icon";

const OTP_LENGTH = 6;

// Only same-site paths are accepted, so `next` can't become an open redirect.
function getSafeNextPath(value: string | string[] | undefined): string {
  return typeof value === "string" && value.startsWith("/") && !value.startsWith("//")
    ? value
    : "/dashboard";
}

interface LoginFormProps {
  searchParams: PageProps<"/login">["searchParams"];
}

export default function LoginForm({ searchParams }: LoginFormProps) {
  const nextPath = getSafeNextPath(use(searchParams).next);

  const [step, setStep] = useState<"email" | "code">("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [isPending, setIsPending] = useState(false);

  async function sendCode() {
    setIsPending(true);
    const { error } = await authClient.emailOtp.sendVerificationOtp({ email, type: "sign-in" });
    setIsPending(false);
    if (error) {
      toast.error(error.message ?? "Kod gönderilemedi.");
      return;
    }
    setOtp("");
    setStep("code");
    toast.success("Kod e-posta adresinize gönderildi.");
  }

  function handleEmailSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendCode();
  }

  function handleResendClick() {
    void sendCode();
  }

  function handleChangeEmailClick() {
    setStep("email");
  }

  async function handleCodeComplete(code: string) {
    setIsPending(true);
    const { error } = await authClient.signIn.emailOtp({ email, otp: code });
    if (error) {
      setIsPending(false);
      setOtp("");
      toast.error(error.message ?? "Kod hatalı veya süresi dolmuş.");
      return;
    }
    // A full navigation, so the server re-reads the new session.
    window.location.assign(nextPath);
  }

  async function handleGoogleClick() {
    setIsPending(true);
    const { error } = await authClient.signIn.social({ provider: "google", callbackURL: nextPath });
    if (error) {
      setIsPending(false);
      toast.error(error.message ?? "Google ile giriş başlatılamadı.");
    }
  }

  if (step === "code") {
    return (
      <LoginCard>
        <div className="flex flex-col items-start gap-3">
          <Button
            variant="ghost"
            size="sm"
            className="-ml-2.5 text-muted-foreground"
            onClick={handleChangeEmailClick}
            disabled={isPending}
          >
            <ArrowLeftIcon aria-hidden data-icon="inline-start" />
            Geri
          </Button>
          <h1 className="font-serif text-4xl font-medium tracking-tight">Kodunu gir</h1>
          <p className="text-sm leading-relaxed wrap-anywhere text-muted-foreground">
            <span className="font-medium text-foreground">{email}</span> adresine gelen kodu girin.
          </p>
        </div>
        <InputOTP
          aria-label="6 haneli giriş kodu"
          maxLength={OTP_LENGTH}
          inputMode="numeric"
          pattern={REGEXP_ONLY_DIGITS}
          autoComplete="one-time-code"
          autoFocus
          containerClassName="justify-center"
          value={otp}
          onChange={setOtp}
          onComplete={handleCodeComplete}
          disabled={isPending}
        >
          <InputOTPGroup className="gap-2">
            {Array.from({ length: OTP_LENGTH }, (_, index) => (
              <InputOTPSlot
                key={index}
                index={index}
                className="size-11 rounded-lg border text-lg first:rounded-lg last:rounded-lg"
              />
            ))}
          </InputOTPGroup>
        </InputOTP>
        <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
          <Button variant="ghost" size="sm" onClick={handleChangeEmailClick} disabled={isPending}>
            E-postayı değiştir
          </Button>
          <span aria-hidden className="text-border">
            ·
          </span>
          <Button variant="ghost" size="sm" onClick={handleResendClick} disabled={isPending}>
            Kodu tekrar gönder
          </Button>
        </div>
      </LoginCard>
    );
  }

  return (
    <LoginCard>
      <EmailStepHeading />
      <form onSubmit={handleEmailSubmit} className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <Label htmlFor="email">E-posta</Label>
          <div className="relative">
            <MailIcon
              aria-hidden
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="ornek@mail.com"
              className="h-11 pl-10"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </div>
        </div>
        <Button type="submit" size="lg" className="h-11" disabled={isPending}>
          Kod gönder
          <ArrowRightIcon aria-hidden data-icon="inline-end" />
        </Button>
      </form>
      <div className="flex items-center gap-4 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-border" />
        veya
        <span className="h-px flex-1 bg-border" />
      </div>
      <Button
        variant="outline"
        size="lg"
        className="h-11"
        onClick={handleGoogleClick}
        disabled={isPending}
      >
        <GoogleIcon />
        Google ile devam et
      </Button>
    </LoginCard>
  );
}

export function LoginFormFallback() {
  return (
    <LoginCard>
      <EmailStepHeading />
      <div className="flex flex-col gap-4">
        <Skeleton className="h-4 w-16" />
        <Skeleton className="h-11" />
        <Skeleton className="h-11" />
      </div>
      <Skeleton className="mt-10 h-11" />
    </LoginCard>
  );
}

function EmailStepHeading() {
  return (
    <div className="flex flex-col gap-3">
      <h1 className="font-serif text-4xl font-medium tracking-tight">Giriş yap</h1>
      <p className="text-sm leading-relaxed text-muted-foreground">
        E-posta adresinize 6 haneli bir giriş kodu göndereceğiz.
      </p>
    </div>
  );
}

interface LoginCardProps {
  children: ReactNode;
}

function LoginCard({ children }: LoginCardProps) {
  return (
    <section className="flex w-full max-w-md flex-col gap-6 rounded-2xl border bg-card px-6 py-7 shadow-sm sm:px-9">
      {children}
    </section>
  );
}
