"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { KeyboardIcon } from "lucide-react";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { checkInSchema } from "@/schemas/ticket";
import type { CheckInInput } from "@/schemas/ticket";

interface ManualEntryProps {
  isPending: boolean;
  // Resolves to whether the code was checked, so the field clears only then.
  onSubmit: (qrToken: string) => Promise<boolean>;
}

// For a phone without a camera (or permission), or a QR code that does not read.
export default function ManualEntry({ isPending, onSubmit }: ManualEntryProps) {
  const {
    formState: { errors },
    handleSubmit,
    register,
    reset,
  } = useForm<CheckInInput>({
    resolver: zodResolver(checkInSchema),
    defaultValues: { qrToken: "" },
  });

  async function handleValidSubmit(data: CheckInInput) {
    if (await onSubmit(data.qrToken)) reset();
  }

  return (
    <form onSubmit={handleSubmit(handleValidSubmit)} noValidate>
      <Field data-invalid={!!errors.qrToken}>
        <FieldLabel htmlFor="qr-token">Bilet kodu</FieldLabel>
        <div className="flex gap-2">
          <Input
            id="qr-token"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="Örn. k7m2p9q4r8s3t6v5"
            className="font-mono"
            aria-invalid={!!errors.qrToken}
            {...register("qrToken")}
          />
          <Button type="submit" variant="outline" disabled={isPending} className="shrink-0">
            <KeyboardIcon aria-hidden data-icon="inline-start" />
            Kontrol et
          </Button>
        </div>
        <FieldDescription>QR okunmazsa biletin altındaki kodu girin.</FieldDescription>
        <FieldError errors={[errors.qrToken]} />
      </Field>
    </form>
  );
}
