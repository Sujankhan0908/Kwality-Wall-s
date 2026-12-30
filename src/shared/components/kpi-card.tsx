import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

import type { Tone } from "./status-badge";

const iconTones: Record<Tone, string> = {
  success: "bg-success-soft text-success",
  warning: "bg-warning-soft text-warning",
  danger: "bg-primary-soft text-primary",
  info: "bg-info-soft text-info",
  neutral: "bg-muted text-foreground",
};

const barTones: Record<Tone, string> = {
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-primary",
  info: "bg-info",
  neutral: "bg-foreground",
};

interface KpiCardProps {
  icon: LucideIcon;
  label: string;
  value: string;
  hint?: string | undefined;
  tone?: Tone | undefined;
  /** 0–100; shows a thin progress bar when set. */
  progress?: number | undefined;
}

export function KpiCard({
  icon: Icon,
  label,
  value,
  hint,
  tone = "neutral",
  progress,
}: KpiCardProps) {
  return (
    <div className="flex min-w-0 flex-col gap-2 rounded-xl border bg-card p-3.5 shadow-card">
      <div className="flex items-center justify-between gap-2">
        <p className="min-w-0 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          {label}
        </p>
        <span
          className={cn(
            "inline-flex size-7 shrink-0 items-center justify-center rounded-lg",
            iconTones[tone],
          )}
        >
          <Icon className="size-4" aria-hidden="true" />
        </span>
      </div>
      <p className="text-2xl font-bold tracking-tight tabular-nums">{value}</p>
      {progress !== undefined ? (
        <div
          className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
          role="progressbar"
          aria-valuenow={Math.round(progress)}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={label}
        >
          <div
            className={cn("h-full rounded-full", barTones[tone])}
            style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
          />
        </div>
      ) : null}
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}
