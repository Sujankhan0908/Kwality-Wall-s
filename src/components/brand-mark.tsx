import { cn } from "@/lib/utils";

export function BrandMark({ className }: { className?: string | undefined }) {
  return (
    <span
      className={cn("inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground", className)}
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" className="size-5" fill="currentColor">
        <circle cx="12" cy="8.5" r="5" />
        <path d="M7.4 11.6h9.2L12 21.5z" opacity="0.85" />
      </svg>
    </span>
  );
}
