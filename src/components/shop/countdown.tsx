"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

function diffParts(target: number) {
  const total = Math.max(0, target - Date.now());
  return {
    total,
    hours: Math.floor(total / 3600000),
    minutes: Math.floor((total % 3600000) / 60000),
    seconds: Math.floor((total % 60000) / 1000),
  };
}

export function Countdown({ endsAt, className }: { endsAt: string | null; className?: string }) {
  const target = endsAt ? new Date(endsAt).getTime() : 0;
  const [parts, setParts] = useState(() => diffParts(target));
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    setParts(diffParts(target));
    const timer = setInterval(() => setParts(diffParts(target)), 1000);
    return () => clearInterval(timer);
  }, [target]);

  if (!endsAt || parts.total <= 0) return null;

  const blocks = [
    { label: "Hrs", value: parts.hours },
    { label: "Min", value: parts.minutes },
    { label: "Sec", value: parts.seconds },
  ];

  return (
    <div className={cn("flex items-center gap-1.5", className)} aria-live="off">
      {blocks.map((block, index) => (
        <span key={block.label} className="flex items-center gap-1.5">
          <span className="flex flex-col items-center rounded-lg bg-ink-900 px-2 py-1 text-white">
            <span className="font-display text-sm font-extrabold leading-none tabular-nums">
              {mounted ? String(block.value).padStart(2, "0") : "--"}
            </span>
            <span className="mt-0.5 text-[8px] font-semibold uppercase tracking-wider text-white/50">
              {block.label}
            </span>
          </span>
          {index < blocks.length - 1 && <span className="text-xs font-bold text-ink-300">:</span>}
        </span>
      ))}
    </div>
  );
}
