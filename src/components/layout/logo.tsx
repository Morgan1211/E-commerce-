import Link from "next/link";
import { cn } from "@/lib/utils";

export function Logo({
  className,
  variant = "dark",
  showTagline = false,
  compact = false,
}: {
  className?: string;
  variant?: "dark" | "light";
  showTagline?: boolean;
  compact?: boolean;
}) {
  return (
    <Link href="/" className={cn("group flex items-center gap-2.5", className)} aria-label="Morgan Deals home">
      <span className="relative grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-[13px] bg-gradient-to-br from-brand-400 via-brand-500 to-brand-700 shadow-[0_8px_18px_-8px_rgba(255,90,0,.8)] transition-transform duration-300 group-hover:-rotate-6">
        <span className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(255,255,255,.45),transparent_60%)]" />
        <svg viewBox="0 0 24 24" className="relative h-5 w-5" fill="none" aria-hidden>
          <path
            d="M4 18V7.2c0-.6.7-.9 1.1-.4l5.4 6.1c.3.3.7.3 1 0l5.4-6.1c.4-.5 1.1-.2 1.1.4V18"
            stroke="white"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      {!compact && (
        <span className="flex flex-col leading-none">
          <span
            className={cn(
              "font-display text-[19px] font-extrabold tracking-[-0.03em]",
              variant === "dark" ? "text-ink-900" : "text-white",
            )}
          >
            Morgan<span className="text-brand-500">Deals</span>
          </span>
          {showTagline && (
            <span
              className={cn(
                "mt-1 text-[10px] font-semibold uppercase tracking-[0.16em]",
                variant === "dark" ? "text-ink-400" : "text-white/60",
              )}
            >
              Shop smart · Live better
            </span>
          )}
        </span>
      )}
    </Link>
  );
}
