"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { confirmFreeOrderAction, startPaymentAction } from "@/actions/order";
import { Button } from "@/components/ui/button";
import { formatPrice } from "@/lib/utils";

interface CheckoutButtonProps {
  orderId: string;
  total: number;
}

export default function CheckoutButton({ orderId, total }: CheckoutButtonProps) {
  const router = useRouter();
  const [isPending, setIsPending] = useState(false);
  const isFree = total === 0;

  async function handleClick() {
    setIsPending(true);
    if (isFree) {
      const result = await confirmFreeOrderAction(orderId);
      setIsPending(false);
      if (!result.ok) {
        toast.error(result.error);
      } else {
        toast.success("Biletleriniz onaylandı.");
      }
      router.refresh();
      return;
    }

    const result = await startPaymentAction(orderId);
    if (!result.ok) {
      setIsPending(false);
      toast.error(result.error);
      router.refresh();
      return;
    }
    // The payment page is iyzico's own site; the button stays disabled until it loads.
    window.location.assign(result.data);
  }

  return (
    <Button size="lg" onClick={handleClick} disabled={isPending}>
      {isFree ? "Bileti onayla" : `${formatPrice(total)} öde`}
    </Button>
  );
}
