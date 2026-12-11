import TicketCard from "@/components/shared/ticket-card";
import { Skeleton } from "@/components/ui/skeleton";
import { getTicketsService } from "@/services/ticket";

interface OrderTicketsProps {
  orderId: string;
}

export default async function OrderTickets({ orderId }: OrderTicketsProps) {
  const tickets = await getTicketsService(orderId);
  if (tickets.length === 0) return null;

  return (
    <section className="flex flex-col gap-4" aria-labelledby="order-tickets-heading">
      <h2 id="order-tickets-heading" className="font-serif text-2xl font-medium">
        QR biletleriniz
      </h2>
      <ul className="grid gap-4 sm:grid-cols-2">
        {tickets.map((ticket) => (
          <li key={ticket.id}>
            <TicketCard ticket={ticket} className="h-full" />
          </li>
        ))}
      </ul>
    </section>
  );
}

export function OrderTicketsFallback() {
  return (
    <div className="flex flex-col gap-4">
      <Skeleton className="h-7 w-40" />
      <Skeleton className="h-80 w-full rounded-2xl sm:w-1/2" />
    </div>
  );
}
