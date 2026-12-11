import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { TicketWithQrCode } from "@/schemas/ticket";

interface TicketCardProps {
  ticket: TicketWithQrCode;
  className?: string;
}

export default function TicketCard({ ticket, className }: TicketCardProps) {
  return (
    <article
      data-slot="ticket-card"
      className={cn("flex flex-col overflow-hidden rounded-2xl border bg-card", className)}
    >
      <div className="flex items-start justify-between gap-3 p-4 sm:p-5">
        <div className="flex min-w-0 flex-col gap-0.5">
          <h3 className="font-medium wrap-break-word">{ticket.ticketType.name}</h3>
          <p className="text-sm wrap-break-word text-muted-foreground">{ticket.holderName}</p>
        </div>
        <TicketStateBadge ticket={ticket} />
      </div>
      {ticket.qrCodeSvg && (
        <div className="flex flex-col items-center gap-3 border-t border-dashed px-4 py-5 sm:px-5">
          <div
            role="img"
            aria-label={`${ticket.ticketType.name} bileti QR kodu`}
            className="aspect-square w-full max-w-56 overflow-hidden rounded-xl [&>svg]:size-full"
            // Safe: the SVG is drawn by the qrcode package from our own random token.
            dangerouslySetInnerHTML={{ __html: ticket.qrCodeSvg }}
          />
          <p className="font-mono text-sm tracking-[0.2em] text-muted-foreground">
            {ticket.qrToken}
          </p>
        </div>
      )}
    </article>
  );
}

interface TicketStateBadgeProps {
  ticket: TicketWithQrCode;
}

// A usable ticket shows its QR code instead of a badge.
function TicketStateBadge({ ticket }: TicketStateBadgeProps) {
  if (ticket.qrCodeSvg) return null;

  const label =
    ticket.status === "cancelled"
      ? "İptal edildi"
      : ticket.status === "refunded"
        ? "İade edildi"
        : ticket.checkedInAt
          ? "Giriş yapıldı"
          : "Etkinlik sona erdi";
  const isProblem = ticket.status !== "active";

  return (
    <Badge
      variant="outline"
      className={cn(
        "h-6 px-2.5",
        isProblem
          ? "border-destructive/20 bg-destructive/10 text-destructive"
          : "border-border bg-secondary text-secondary-foreground",
      )}
    >
      {label}
    </Badge>
  );
}
