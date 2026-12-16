import { CircleCheckIcon, CircleXIcon, TriangleAlertIcon } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import type { CheckInResult } from "@/constants/ticket";
import { cn, formatEventTime } from "@/lib/utils";
import type { CheckInOutcome } from "@/schemas/ticket";

const RESULT_CLASSES: Record<CheckInResult, string> = {
  valid: "bg-success text-success-foreground",
  already_used: "bg-warning text-warning-foreground",
  invalid: "bg-destructive text-destructive-foreground",
};

const RESULT_TITLES: Record<CheckInResult, string> = {
  valid: "Giriş onaylandı",
  already_used: "Bu bilet zaten kullanıldı",
  invalid: "Geçersiz bilet",
};

const RESULT_ICONS: Record<CheckInResult, LucideIcon> = {
  valid: CircleCheckIcon,
  already_used: TriangleAlertIcon,
  invalid: CircleXIcon,
};

interface ScanResultProps {
  outcome: CheckInOutcome;
  onDismiss: () => void;
}

// Covers the camera in the result's color, readable at a glance at the door.
export default function ScanResult({ outcome, onDismiss }: ScanResultProps) {
  const { result, ticket } = outcome;
  const Icon = RESULT_ICONS[result];

  return (
    <button
      type="button"
      data-slot="scan-result"
      role="status"
      aria-live="assertive"
      onClick={onDismiss}
      className={cn(
        "absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset",
        RESULT_CLASSES[result],
      )}
    >
      <Icon aria-hidden className="size-16" />
      <span className="font-serif text-3xl font-medium">{RESULT_TITLES[result]}</span>
      {ticket ? (
        <span className="flex flex-col gap-1">
          <span className="text-xl font-semibold wrap-break-word">{ticket.holderName}</span>
          <span className="text-sm opacity-90">{ticket.ticketType.name}</span>
          {result === "already_used" && ticket.checkedInAt && (
            <span className="text-sm opacity-90">
              İlk giriş: {formatEventTime(ticket.checkedInAt)}
            </span>
          )}
        </span>
      ) : (
        <span className="max-w-xs text-sm opacity-90">
          Bu etkinliğe ait geçerli bir bilet bulunamadı.
        </span>
      )}
      <span className="mt-2 text-xs font-medium opacity-80">Sıradaki için dokunun</span>
    </button>
  );
}
