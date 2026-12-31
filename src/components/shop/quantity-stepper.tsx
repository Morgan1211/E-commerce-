"use client";

import { Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

export function QuantityStepper({
  value,
  onChange,
  max = 99,
  min = 1,
  size = "md",
  className,
}: {
  value: number;
  onChange: (value: number) => void;
  max?: number;
  min?: number;
  size?: "sm" | "md";
  className?: string;
}) {
  return (
    <div
      className={cn(
        "inline-flex items-center rounded-xl border border-ink-200 bg-white",
        size === "sm" ? "h-8" : "h-11",
        className,
      )}
    >
      <button
        type="button"
        onClick={() => onChange(Math.max(min, value - 1))}
        disabled={value <= min}
        aria-label="Decrease quantity"
        className={cn(
          "grid place-items-center text-ink-500 transition-colors hover:text-ink-900 disabled:opacity-30",
          size === "sm" ? "h-8 w-8" : "h-11 w-10",
        )}
      >
        <Minus className={size === "sm" ? "h-3 w-3" : "h-4 w-4"} />
      </button>
      <span
        className={cn(
          "min-w-6 select-none text-center font-semibold text-ink-900",
          size === "sm" ? "text-[12px]" : "text-sm",
        )}
      >
        {value}
      </span>
      <button
        type="button"
        onClick={() => onChange(Math.min(max, value + 1))}
        disabled={value >= max}
        aria-label="Increase quantity"
        className={cn(
          "grid place-items-center text-ink-500 transition-colors hover:text-ink-900 disabled:opacity-30",
          size === "sm" ? "h-8 w-8" : "h-11 w-10",
        )}
      >
        <Plus className={size === "sm" ? "h-3 w-3" : "h-4 w-4"} />
      </button>
    </div>
  );
}
