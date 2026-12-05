import { CircleCheckIcon, CircleOffIcon, EyeIcon, Settings2Icon } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import type { EventStatus } from "@/constants/event";
import { cn } from "@/lib/utils";
import type { EventDetail } from "@/schemas/event";

interface Notice {
  Icon: LucideIcon;
  title: string;
  description?: string;
  isDestructive?: boolean;
}

// A published event needs no notice.
const NOTICES: Record<Exclude<EventStatus, "published">, Notice> = {
  draft: {
    Icon: EyeIcon,
    title: "Önizleme",
    description: "Etkinlik taslak olduğu için bu sayfayı yalnızca siz görebilirsiniz.",
  },
  cancelled: { Icon: CircleOffIcon, title: "Bu etkinlik iptal edildi", isDestructive: true },
  completed: { Icon: CircleCheckIcon, title: "Bu etkinlik sona erdi" },
};

interface EventNoticeProps {
  event: EventDetail;
  isHost: boolean;
}

export default function EventNotice({ event, isHost }: EventNoticeProps) {
  const notice = event.status === "published" ? null : NOTICES[event.status];
  if (!notice && !isHost) return null;

  const manageButton = isHost && (
    <Button
      variant="outline"
      className="self-start bg-transparent sm:self-auto"
      nativeButton={false}
      render={<Link href={`/dashboard/events/${event.id}`} />}
    >
      <Settings2Icon aria-hidden data-icon="inline-start" />
      Etkinliği yönet
    </Button>
  );

  if (!notice) return <div className="flex justify-end">{manageButton}</div>;

  return (
    <aside
      role="status"
      className={cn(
        "flex flex-col gap-3 rounded-2xl border px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5",
        notice.isDestructive
          ? "border-destructive/30 bg-destructive/10 text-destructive"
          : "bg-card",
      )}
    >
      <div className="flex items-start gap-3">
        <notice.Icon aria-hidden className="mt-0.5 size-5 shrink-0" />
        <div className="flex flex-col gap-1">
          <p className="font-medium">{notice.title}</p>
          {notice.description && (
            <p className="text-sm leading-relaxed text-muted-foreground">{notice.description}</p>
          )}
        </div>
      </div>
      {manageButton}
    </aside>
  );
}
