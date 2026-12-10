import { cn } from "@/lib/format";

interface LogoProps {
  className?: string;
  showWordmark?: boolean;
  size?: "sm" | "md" | "lg";
}

export function FluxJourLogo({
  className,
  showWordmark = true,
  size = "md",
}: LogoProps) {
  const iconDim =
    size === "sm" ? "h-7 w-7" : size === "lg" ? "h-10 w-10" : "h-8 w-8";
  const textDim =
    size === "sm"
      ? "text-base"
      : size === "lg"
        ? "text-xl"
        : "text-[17px]";

  return (
    <span className={cn("inline-flex items-center gap-2.5 shrink-0", className)}>
      <svg
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={cn(iconDim, "shrink-0")}
        aria-hidden="true"
      >
        <rect width="36" height="36" rx="9" fill="#0F172A" />
        <rect x="8.5" y="19.5" width="4.5" height="8" rx="1.6" fill="#94A3B8" />
        <rect x="15.75" y="14.5" width="4.5" height="13" rx="1.6" fill="#FFFFFF" />
        <rect x="23" y="8.5" width="4.5" height="19" rx="1.6" fill="#10B981" />
      </svg>
      {showWordmark && (
        <span
          className={cn(
            textDim,
            "font-bold tracking-tight text-slate-900 whitespace-nowrap"
          )}
        >
          Flux<span className="text-emerald-600">Jour</span>
        </span>
      )}
    </span>
  );
}
