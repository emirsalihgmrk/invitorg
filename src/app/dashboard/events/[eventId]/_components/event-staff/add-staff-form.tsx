"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { UserPlusIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { addEventStaffAction } from "@/actions/event";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { addEventStaffSchema } from "@/schemas/event";
import type { AddEventStaffInput } from "@/schemas/event";

interface AddStaffFormProps {
  eventId: string;
}

export default function AddStaffForm({ eventId }: AddStaffFormProps) {
  const router = useRouter();
  const {
    formState: { errors, isSubmitting },
    handleSubmit,
    register,
    reset,
    setError,
  } = useForm<AddEventStaffInput>({
    resolver: zodResolver(addEventStaffSchema),
    defaultValues: { email: "" },
  });

  async function handleValidSubmit(data: AddEventStaffInput) {
    const result = await addEventStaffAction(eventId, data);
    if (!result.ok) {
      setError("email", { message: result.error });
      return;
    }
    toast.success("Görevli eklendi, kendisine e-posta gönderildi.");
    reset();
    router.refresh();
  }

  return (
    <form
      onSubmit={handleSubmit(handleValidSubmit)}
      noValidate
      className="rounded-2xl border bg-card p-4 sm:p-5"
    >
      <Field data-invalid={!!errors.email}>
        <FieldLabel htmlFor="staff-email">Görevli ekle</FieldLabel>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            id="staff-email"
            type="email"
            inputMode="email"
            autoComplete="off"
            placeholder="ornek@eposta.com"
            aria-invalid={!!errors.email}
            {...register("email")}
          />
          <Button type="submit" disabled={isSubmitting} className="shrink-0">
            <UserPlusIcon aria-hidden data-icon="inline-start" />
            Ekle
          </Button>
        </div>
        <FieldDescription>
          Görevlinin Invitorg’a en az bir kez giriş yapmış olması gerekir.
        </FieldDescription>
        <FieldError errors={[errors.email]} />
      </Field>
    </form>
  );
}
