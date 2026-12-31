"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { Search, X, Loader2, TrendingUp } from "lucide-react";
import { cn, formatMoney } from "@/lib/utils";

interface Suggestion {
  name: string;
  slug: string;
  image: string;
  price: number;
}

const QUICK_TERMS = ["iPhone 15", "AirPods Pro", "MacBook Air", "Air fryer", "PS5", "Milo"];

export function SearchBar({ className, initialQuery = "" }: { className?: string; initialQuery?: string }) {
  const router = useRouter();
  const [term, setTerm] = useState(initialQuery);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<Suggestion[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  useEffect(() => {
    if (term.trim().length < 2) {
      setResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const response = await fetch(`/api/search/suggest?q=${encodeURIComponent(term)}`);
        if (response.ok) setResults((await response.json()).suggestions ?? []);
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 260);
    return () => clearTimeout(timer);
  }, [term]);

  function submit(event: React.FormEvent) {
    event.preventDefault();
    setOpen(false);
    if (term.trim()) router.push(`/products?q=${encodeURIComponent(term.trim())}`);
  }

  return (
    <div ref={containerRef} className={cn("relative w-full", className)}>
      <form onSubmit={submit} className="group relative">
        <div className="flex h-11 items-center overflow-hidden rounded-full border border-ink-200 bg-white transition-all focus-within:border-brand-500 focus-within:shadow-[0_0_0_4px_rgba(255,90,0,.08)]">
          <Search className="ml-4 h-4 w-4 shrink-0 text-ink-400" />
          <input
            value={term}
            onChange={(event) => {
              setTerm(event.target.value);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            placeholder="Search products, brands and categories…"
            aria-label="Search products"
            className="h-full w-full bg-transparent px-3 text-sm text-ink-800 placeholder:text-ink-400"
          />
          {term && (
            <button
              type="button"
              onClick={() => {
                setTerm("");
                setResults([]);
              }}
              aria-label="Clear search"
              className="mr-1 rounded-full p-1.5 text-ink-400 hover:bg-ink-100 hover:text-ink-700"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="submit"
            className="mr-1 hidden h-9 shrink-0 items-center gap-1.5 rounded-full bg-brand-500 px-4 text-[13px] font-semibold text-white transition-colors hover:bg-brand-600 sm:flex"
          >
            Search
          </button>
        </div>
      </form>

      {open && (
        <div className="absolute left-0 right-0 top-[calc(100%+8px)] z-50 overflow-hidden rounded-2xl border border-ink-100 bg-white shadow-lift animate-fade-up">
          {term.trim().length < 2 ? (
            <div className="p-4">
              <p className="mb-3 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-ink-400">
                <TrendingUp className="h-3.5 w-3.5" /> Trending searches
              </p>
              <div className="flex flex-wrap gap-2">
                {QUICK_TERMS.map((quick) => (
                  <button
                    key={quick}
                    onClick={() => {
                      setTerm(quick);
                      setOpen(false);
                      router.push(`/products?q=${encodeURIComponent(quick)}`);
                    }}
                    className="chip"
                  >
                    {quick}
                  </button>
                ))}
              </div>
            </div>
          ) : loading && results.length === 0 ? (
            <div className="flex items-center gap-2 p-5 text-sm text-ink-500">
              <Loader2 className="h-4 w-4 animate-spin" /> Searching the catalogue…
            </div>
          ) : results.length === 0 ? (
            <div className="p-5 text-sm text-ink-500">
              No matches for <span className="font-semibold text-ink-800">“{term}”</span>. Try a different keyword.
            </div>
          ) : (
            <ul className="max-h-[380px] overflow-auto p-2">
              {results.map((item) => (
                <li key={item.slug}>
                  <Link
                    href={`/product/${item.slug}`}
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-3 rounded-xl px-2.5 py-2 transition-colors hover:bg-ink-50"
                  >
                    <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-ink-100 bg-white">
                      {item.image && (
                        <Image src={item.image} alt="" fill sizes="44px" className="object-contain p-1" />
                      )}
                    </div>
                    <span className="line-clamp-1 flex-1 text-sm text-ink-700">{item.name}</span>
                    <span className="text-sm font-semibold text-ink-900">{formatMoney(item.price)}</span>
                  </Link>
                </li>
              ))}
              <li className="border-t border-ink-100 p-2 pt-3">
                <button
                  onClick={submit}
                  className="w-full rounded-lg py-2 text-center text-[13px] font-semibold text-brand-600 hover:bg-brand-50"
                >
                  See all results for “{term}”
                </button>
              </li>
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
