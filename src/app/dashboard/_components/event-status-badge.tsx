import { Badge } from "@/components/ui/badge";
import type { EventStatus } from "@/constants/event";
import { cn } from "@/lib/utils";

const STATUS_LABELS: Record<EventStatus, string> = {
  draft: "Taslak",
  published: "Yayında",
  cancelled: "İptal edildi",
  completed: "Tamamlandı",
};

const STATUS_CLASSES: Record<EventStatus, string> = {
  draft: "border-border bg-secondary text-secondary-foreground",
  published: "border-primary/20 bg-primary text-primary-foreground",
  cancelled: "border-destructive/20 bg-destructive/10 text-destructive",
  completed: "border-border bg-muted text-muted-foreground",
};

const DOT_CLASSES: Record<EventStatus, string> = {
  draft: "bg-muted-foreground",
  published: "bg-primary-foreground",
  cancelled: "bg-destructive",
  completed: "bg-muted-foreground",
};

interface EventStatusBadgeProps {
  status: EventStatus;
}

export default function EventStatusBadge({ status }: EventStatusBadgeProps) {
  return (
    <Badge variant="outline" className={cn("h-6 px-2.5", STATUS_CLASSES[status])}>
      <span aria-hidden className={cn("size-1.5 rounded-full", DOT_CLASSES[status])} />
      {STATUS_LABELS[status]}
    </Badge>
  );
}
