import { cn, statusLabel, statusTone } from "@/lib/utils";

export function StatusPill({ status, className }: { status: string; className?: string }) {
  return (
    <span className={cn("badge border", statusTone(status), className)}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {statusLabel(status)}
    </span>
  );
}
