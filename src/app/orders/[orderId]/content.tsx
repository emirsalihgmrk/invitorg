import { notFound } from "next/navigation";
import { Suspense } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { getOrderService } from "@/services/order";

import OrderSummary from "./_components/order-summary";
import OrderTickets, { OrderTicketsFallback } from "./_components/order-tickets";

interface ContentProps {
  params: PageProps<"/orders/[orderId]">["params"];
}

export default async function Content({ params }: ContentProps) {
  const { orderId } = await params;
  const order = await getOrderService(orderId);
  if (!order) notFound();

  return (
    <>
      <OrderSummary order={order} />
      {order.status === "paid" && (
        <Suspense fallback={<OrderTicketsFallback />}>
          <OrderTickets orderId={order.id} />
        </Suspense>
      )}
    </>
  );
}

export function ContentFallback() {
  return (
    <div className="flex flex-col gap-6 rounded-3xl border bg-card p-5 sm:p-8">
      <div className="flex items-center justify-between gap-4">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-6 w-32 rounded-full" />
      </div>
      <Skeleton className="h-36 w-full rounded-2xl" />
      <div className="flex flex-col gap-4">
        <Skeleton className="h-6 w-28" />
        <Skeleton className="h-14 w-full" />
        <Skeleton className="h-14 w-full" />
      </div>
    </div>
  );
}
