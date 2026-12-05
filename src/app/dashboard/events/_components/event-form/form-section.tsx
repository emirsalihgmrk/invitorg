import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { FieldGroup } from "@/components/ui/field";

interface FormSectionProps {
  title: string;
  Icon: LucideIcon;
  children: ReactNode;
}

export default function FormSection({ title, Icon, children }: FormSectionProps) {
  return (
    <section className="flex flex-col gap-5 border-t border-border/80 pt-6 first:border-0 first:pt-0 sm:gap-6 sm:pt-7">
      <div className="flex items-center gap-3">
        <span className="flex size-9 items-center justify-center rounded-lg bg-secondary text-primary">
          <Icon aria-hidden className="size-4" />
        </span>
        <h2 className="font-semibold tracking-tight">{title}</h2>
      </div>
      <FieldGroup>{children}</FieldGroup>
    </section>
  );
}
