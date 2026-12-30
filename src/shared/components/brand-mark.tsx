import { cn } from "@/lib/utils";

interface BrandMarkProps {
  variant?: "red" | "white";
  className?: string | undefined;
}

export function BrandMark({ variant = "red", className }: BrandMarkProps) {
  const src =
    variant === "white"
      ? "/assets/branding/kwality-walls-white.png"
      : "/assets/branding/kwality-walls-red.png";

  return (
    <img
      src={src}
      alt="Kwality Wall's"
      width={84}
      height={50}
      className={cn("h-7 w-auto shrink-0 object-contain select-none", className)}
    />
  );
}
