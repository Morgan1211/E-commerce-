import Link from "next/link";
import { ArrowDownRight, ArrowUpRight, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export function StatCard({
  label,
  value,
  delta,
  icon: Icon,
  hint,
  tone = "brand",
}: {
  label: string;
  value: string;
  delta?: number;
  icon: LucideIcon;
  hint?: string;
  tone?: "brand" | "mint" | "sky" | "violet" | "amber";
}) {
  const tones: Record<string, string> = {
    brand: "bg-brand-50 text-brand-600",
    mint: "bg-mint-50 text-mint-600",
    sky: "bg-sky-50 text-sky-600",
    violet: "bg-violet-50 text-violet-600",
    amber: "bg-amber-50 text-amber-600",
  };

  return (
    <div className="rounded-2xl border border-ink-100 bg-white p-4">
      <div className="flex items-start justify-between">
        <span className={cn("grid h-9 w-9 place-items-center rounded-xl", tones[tone])}>
          <Icon className="h-4 w-4" />
        </span>
        {typeof delta === "number" && (
          <span
            className={cn(
              "flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[10.5px] font-bold",
              delta >= 0 ? "bg-mint-50 text-mint-700" : "bg-rose-50 text-rose-600",
            )}
          >
            {delta >= 0 ? <ArrowUpRight className="h-2.5 w-2.5" /> : <ArrowDownRight className="h-2.5 w-2.5" />}
            {Math.abs(delta)}%
          </span>
        )}
      </div>
      <p className="mt-3 font-display text-[22px] font-extrabold leading-none tracking-tight text-ink-900">{value}</p>
      <p className="mt-1.5 text-[11.5px] font-medium text-ink-500">{label}</p>
      {hint && <p className="mt-0.5 text-[10.5px] text-ink-400">{hint}</p>}
    </div>
  );
}

export function AdminPageHeader({
  title,
  description,
  actions,
  breadcrumb,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  breadcrumb?: Array<{ label: string; href?: string }>;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        {breadcrumb && (
          <div className="mb-1.5 flex items-center gap-1.5 text-[11.5px] text-ink-400">
            {breadcrumb.map((item, index) => (
              <span key={item.label} className="flex items-center gap-1.5">
                {index > 0 && <span className="text-ink-300">/</span>}
                {item.href ? (
                  <Link href={item.href} className="hover:text-ink-700">
                    {item.label}
                  </Link>
                ) : (
                  <span>{item.label}</span>
                )}
              </span>
            ))}
          </div>
        )}
        <h1 className="font-display text-xl font-extrabold tracking-tight text-ink-900 sm:text-[26px]">{title}</h1>
        {description && <p className="mt-1 text-[12.5px] text-ink-500">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({
  title,
  description,
  action,
  children,
  className,
}: {
  title?: string;
  description?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("rounded-2xl border border-ink-100 bg-white", className)}>
      {(title || action) && (
        <header className="flex items-center justify-between gap-3 border-b border-ink-100 px-4 py-3">
          <div>
            {title && <h2 className="font-display text-[13.5px] font-bold text-ink-900">{title}</h2>}
            {description && <p className="text-[11px] text-ink-400">{description}</p>}
          </div>
          {action}
        </header>
      )}
      <div className="p-4">{children}</div>
    </section>
  );
}

export function TableShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[720px] text-left text-[12.5px]">{children}</table>
    </div>
  );
}

export function Th({ children, className }: { children?: React.ReactNode; className?: string }) {
  return (
    <th
      className={cn(
        "border-b border-ink-100 px-3 py-2.5 text-[10.5px] font-bold uppercase tracking-wider text-ink-400",
        className,
      )}
    >
      {children}
    </th>
  );
}

export function Td({ children, className }: { children?: React.ReactNode; className?: string }) {
  return <td className={cn("border-b border-ink-50 px-3 py-2.5 align-middle text-ink-700", className)}>{children}</td>;
}
