import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

interface SectionCardProps {
  title?: string | undefined;
  description?: string | undefined;
  action?: ReactNode;
  children: ReactNode;
  className?: string | undefined;
  contentClassName?: string | undefined;
}

export function SectionCard({
  title,
  description,
  action,
  children,
  className,
  contentClassName,
}: SectionCardProps) {
  return (
    <section
      className={cn("flex min-w-0 flex-col rounded-xl border bg-card shadow-card", className)}
    >
      {title ? (
        <header className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2.5 px-4 pt-4">
          <div className="min-w-0">
            <h2 className="text-sm font-semibold tracking-tight">{title}</h2>
            {description ? (
              <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>
            ) : null}
          </div>
          {action ? <div className="shrink-0">{action}</div> : null}
        </header>
      ) : null}
      <div className={cn("min-w-0 flex-1 p-4", contentClassName)}>{children}</div>
    </section>
  );
}
