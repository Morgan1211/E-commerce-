import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export function Pagination({
  page,
  totalPages,
  baseParams,
}: {
  page: number;
  totalPages: number;
  baseParams: Record<string, string | string[] | undefined>;
}) {
  if (totalPages <= 1) return null;

  const buildHref = (target: number) => {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(baseParams)) {
      if (!value) continue;
      if (Array.isArray(value)) value.forEach((item) => params.append(key, item));
      else params.set(key, value);
    }
    params.set("page", String(target));
    return `?${params.toString()}`;
  };

  const pages: number[] = [];
  const start = Math.max(1, page - 2);
  const end = Math.min(totalPages, start + 4);
  for (let index = start; index <= end; index += 1) pages.push(index);

  return (
    <nav className="mt-8 flex items-center justify-center gap-1.5" aria-label="Pagination">
      <Link
        href={buildHref(Math.max(1, page - 1))}
        aria-disabled={page === 1}
        className={cn(
          "grid h-9 w-9 place-items-center rounded-lg border border-ink-200 text-ink-600 transition-colors",
          page === 1 ? "pointer-events-none opacity-40" : "hover:border-ink-300 hover:bg-ink-50",
        )}
      >
        <ChevronLeft className="h-4 w-4" />
      </Link>

      {start > 1 && (
        <>
          <Link href={buildHref(1)} className="grid h-9 min-w-9 place-items-center rounded-lg border border-ink-200 px-2 text-[13px] font-medium text-ink-600 hover:bg-ink-50">
            1
          </Link>
          {start > 2 && <span className="px-1 text-ink-300">…</span>}
        </>
      )}

      {pages.map((item) => (
        <Link
          key={item}
          href={buildHref(item)}
          aria-current={item === page ? "page" : undefined}
          className={cn(
            "grid h-9 min-w-9 place-items-center rounded-lg border px-2 text-[13px] font-semibold transition-colors",
            item === page
              ? "border-brand-500 bg-brand-500 text-white"
              : "border-ink-200 text-ink-600 hover:bg-ink-50",
          )}
        >
          {item}
        </Link>
      ))}

      {end < totalPages && (
        <>
          {end < totalPages - 1 && <span className="px-1 text-ink-300">…</span>}
          <Link href={buildHref(totalPages)} className="grid h-9 min-w-9 place-items-center rounded-lg border border-ink-200 px-2 text-[13px] font-medium text-ink-600 hover:bg-ink-50">
            {totalPages}
          </Link>
        </>
      )}

      <Link
        href={buildHref(Math.min(totalPages, page + 1))}
        aria-disabled={page === totalPages}
        className={cn(
          "grid h-9 w-9 place-items-center rounded-lg border border-ink-200 text-ink-600 transition-colors",
          page === totalPages ? "pointer-events-none opacity-40" : "hover:border-ink-300 hover:bg-ink-50",
        )}
      >
        <ChevronRight className="h-4 w-4" />
      </Link>
    </nav>
  );
}
