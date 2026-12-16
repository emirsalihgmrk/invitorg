"use client";

import { UserMinusIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { removeEventStaffAction } from "@/actions/event";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import type { EventStaffMember } from "@/schemas/event";

interface RemoveStaffButtonProps {
  eventId: string;
  member: EventStaffMember;
}

export default function RemoveStaffButton({ eventId, member }: RemoveStaffButtonProps) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, setIsPending] = useState(false);
  const label = member.user.name || member.user.email;

  function handleOpenChange(open: boolean) {
    // Keep the dialog open until the request settles.
    if (!isPending) setIsOpen(open);
  }

  async function handleRemoveClick() {
    setIsPending(true);
    const result = await removeEventStaffAction(eventId, member.userId);
    setIsPending(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    setIsOpen(false);
    toast.success("Görevli çıkarıldı.");
    router.refresh();
  }

  return (
    <AlertDialog open={isOpen} onOpenChange={handleOpenChange}>
      <AlertDialogTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            aria-label={`${label} görevliliğini kaldır`}
            className="shrink-0 text-destructive hover:text-destructive"
          />
        }
      >
        <UserMinusIcon aria-hidden />
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="font-serif text-2xl">
            Görevli çıkarılsın mı?
          </AlertDialogTitle>
          <AlertDialogDescription>
            {label} artık bu etkinlikte giriş yapamayacak.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Vazgeç</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={handleRemoveClick} disabled={isPending}>
            Çıkar
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
