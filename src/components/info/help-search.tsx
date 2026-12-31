"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";

export interface HelpArticle {
  question: string;
  answer: string;
  section: string;
  href?: string;
}

export function HelpSearch({ articles }: { articles: HelpArticle[] }) {
  const [query, setQuery] = useState("");
  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return articles;
    return articles.filter(
      (article) =>
        article.question.toLowerCase().includes(q) || article.answer.toLowerCase().includes(q),
    );
  }, [articles, query]);

  return (
    <div>
      <div className="relative mx-auto max-w-xl">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-300" />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search help — delivery, returns, payment…"
          className="input h-11 pl-10 text-[13px]"
          aria-label="Search help articles"
        />
      </div>

      <p className="mt-3 text-center text-[11.5px] text-ink-400">
        {results.length} article{results.length === 1 ? "" : "s"}
        {query ? ` for “${query}”` : ""}
      </p>

      <div className="mt-5 space-y-2">
        {results.map((article) => (
          <details key={article.question} className="group rounded-xl border border-ink-100 bg-white px-4 py-3 open:border-brand-200 open:bg-brand-50/30">
            <summary className="flex cursor-pointer items-center justify-between gap-3 text-[13px] font-semibold text-ink-900 marker:content-none">
              {article.question}
              <span className="shrink-0 text-[10px] font-bold uppercase tracking-wide text-ink-300 group-open:text-brand-500">
                {article.section}
              </span>
            </summary>
            <p className="mt-2 text-[12.5px] leading-6 text-ink-500">
              {article.answer}{" "}
              {article.href && (
                <Link href={article.href} className="font-semibold text-brand-600 hover:underline">
                  Learn more →
                </Link>
              )}
            </p>
          </details>
        ))}
        {results.length === 0 && (
          <div className="rounded-xl border border-dashed border-ink-200 p-8 text-center">
            <p className="text-[13px] font-semibold text-ink-800">No articles matched that.</p>
            <p className="mt-1 text-[12px] text-ink-500">
              Try “delivery”, “refund” or{" "}
              <Link href="/contact" className="font-semibold text-brand-600 hover:underline">
                message our team
              </Link>
              .
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
