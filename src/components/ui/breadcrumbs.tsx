import Link from "next/link";
import { ChevronRight } from "lucide-react";

export function Breadcrumbs({ items }: { items: Array<{ label: string; href?: string }> }) {
  return (
    <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-[12px] text-ink-400">
      <Link href="/" className="transition-colors hover:text-brand-600">
        Home
      </Link>
      {items.map((item) => (
        <span key={item.label} className="flex items-center gap-1.5">
          <ChevronRight className="h-3 w-3 text-ink-300" />
          {item.href ? (
            <Link href={item.href} className="transition-colors hover:text-brand-600">
              {item.label}
            </Link>
          ) : (
            <span className="font-medium text-ink-600">{item.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}
