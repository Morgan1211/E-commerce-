"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useState, useTransition } from "react";
import { SlidersHorizontal, X, ChevronDown, Loader2 } from "lucide-react";
import { cn, formatMoney } from "@/lib/utils";

interface FilterProps {
  categories: Array<{ name: string; slug: string; product_count?: number }>;
  brands: string[];
  priceBounds: { min: number; max: number };
  total: number;
  activeCategory?: string;
}

const SORT_OPTIONS = [
  { value: "relevance", label: "Recommended" },
  { value: "best-selling", label: "Best selling" },
  { value: "newest", label: "Newest arrivals" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "rating", label: "Top rated" },
  { value: "discount", label: "Biggest discount" },
];

const RATINGS = [4, 3, 2];

export function FilterSidebar({ categories, brands, priceBounds, total, activeCategory }: FilterProps) {
  const router = useRouter();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [minPrice, setMinPrice] = useState(params.get("min") ?? "");
  const [maxPrice, setMaxPrice] = useState(params.get("max") ?? "");

  const selectedBrands = params.getAll("brand");
  const selectedRating = params.get("rating");

  const update = useCallback(
    (mutate: (next: URLSearchParams) => void) => {
      const next = new URLSearchParams(params.toString());
      mutate(next);
      next.delete("page");
      startTransition(() => {
        router.push(`?${next.toString()}`, { scroll: false });
      });
    },
    [params, router],
  );

  const toggleBrand = (brand: string) =>
    update((next) => {
      const current = next.getAll("brand");
      next.delete("brand");
      const updated = current.includes(brand) ? current.filter((item) => item !== brand) : [...current, brand];
      updated.forEach((item) => next.append("brand", item));
    });

  const setRating = (rating: number) =>
    update((next) => {
      if (selectedRating === String(rating)) next.delete("rating");
      else next.set("rating", String(rating));
    });

  const setCategory = (slug: string) =>
    update((next) => {
      if (slug && next.get("category") !== slug) next.set("category", slug);
      else next.delete("category");
    });

  const applyPrice = () => {
    update((next) => {
      if (minPrice) next.set("min", minPrice);
      else next.delete("min");
      if (maxPrice) next.set("max", maxPrice);
      else next.delete("max");
    });
  };

  const clearAll = () => {
    setMinPrice("");
    setMaxPrice("");
    startTransition(() => router.push("?", { scroll: false }));
  };

  const activeCount =
    selectedBrands.length + (selectedRating ? 1 : 0) + (params.get("min") || params.get("max") ? 1 : 0);

  const panel = (
    <div className="space-y-6">
      <div>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-[13px] font-bold uppercase tracking-wider text-ink-900">Filters</h3>
          {activeCount > 0 && (
            <button onClick={clearAll} className="text-[12px] font-semibold text-brand-600 hover:underline">
              Clear all ({activeCount})
            </button>
          )}
        </div>
        <p className="text-[12px] text-ink-500">
          {pending ? (
            <span className="flex items-center gap-1.5">
              <Loader2 className="h-3 w-3 animate-spin" /> Updating…
            </span>
          ) : (
            `${total} product${total === 1 ? "" : "s"} found`
          )}
        </p>
      </div>

      <FilterSection title="Department">
        <div className="space-y-0.5">
          {categories.map((category) => {
            const active = activeCategory === category.slug;
            return (
              <button
                key={category.slug}
                onClick={() => setCategory(category.slug)}
                className={cn(
                  "flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[13px] transition-colors",
                  active ? "bg-brand-50 font-semibold text-brand-700" : "text-ink-600 hover:bg-ink-50",
                )}
              >
                <span className="truncate">{category.name}</span>
                <span className={cn("text-[11px]", active ? "text-brand-500" : "text-ink-400")}>
                  {category.product_count ?? 0}
                </span>
              </button>
            );
          })}
        </div>
      </FilterSection>

      <FilterSection title="Price (GH₵)">
        <div className="flex items-center gap-2">
          <input
            type="number"
            inputMode="numeric"
            value={minPrice}
            onChange={(event) => setMinPrice(event.target.value)}
            placeholder={String(Math.floor(priceBounds.min))}
            aria-label="Minimum price"
            className="input h-9 px-2.5 text-[12px]"
          />
          <span className="text-ink-300">—</span>
          <input
            type="number"
            inputMode="numeric"
            value={maxPrice}
            onChange={(event) => setMaxPrice(event.target.value)}
            placeholder={String(Math.ceil(priceBounds.max))}
            aria-label="Maximum price"
            className="input h-9 px-2.5 text-[12px]"
          />
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {[
            { label: "Under 200", min: 0, max: 200 },
            { label: "200 – 1,000", min: 200, max: 1000 },
            { label: "1,000 – 5,000", min: 1000, max: 5000 },
            { label: "5,000+", min: 5000, max: "" },
          ].map((band) => (
            <button
              key={band.label}
              onClick={() => {
                setMinPrice(String(band.min));
                setMaxPrice(String(band.max));
                update((next) => {
                  next.set("min", String(band.min));
                  if (band.max) next.set("max", String(band.max));
                  else next.delete("max");
                });
              }}
              className="rounded-lg border border-ink-200 px-2 py-1 text-[11px] text-ink-600 hover:border-brand-300 hover:text-brand-700"
            >
              {band.label}
            </button>
          ))}
        </div>
        <button onClick={applyPrice} className="btn btn-dark btn-sm mt-2 w-full">
          Apply price
        </button>
        <p className="mt-2 text-[11px] text-ink-400">
          Catalogue range: {formatMoney(priceBounds.min, { decimals: false })} –{" "}
          {formatMoney(priceBounds.max, { decimals: false })}
        </p>
      </FilterSection>

      {brands.length > 0 && (
        <FilterSection title="Brand">
          <div className="max-h-56 space-y-1 overflow-auto pr-1">
            {brands.map((brand) => (
              <label
                key={brand}
                className="flex cursor-pointer items-center gap-2.5 rounded-lg px-1 py-1.5 text-[13px] text-ink-600 hover:bg-ink-50"
              >
                <input
                  type="checkbox"
                  checked={selectedBrands.includes(brand)}
                  onChange={() => toggleBrand(brand)}
                  className="h-3.5 w-3.5 rounded border-ink-300 text-brand-500 focus:ring-brand-500/30"
                />
                {brand}
              </label>
            ))}
          </div>
        </FilterSection>
      )}

      <FilterSection title="Customer rating">
        <div className="space-y-1">
          {RATINGS.map((rating) => (
            <button
              key={rating}
              onClick={() => setRating(rating)}
              className={cn(
                "flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-[13px] transition-colors",
                selectedRating === String(rating)
                  ? "bg-brand-50 font-semibold text-brand-700"
                  : "text-ink-600 hover:bg-ink-50",
              )}
            >
              <span className="flex text-amber-400">
                {Array.from({ length: 5 }).map((_, index) => (
                  <span key={index} className={index < rating ? "" : "text-ink-200"}>
                    ★
                  </span>
                ))}
              </span>
              <span>&amp; up</span>
            </button>
          ))}
        </div>
      </FilterSection>
    </div>
  );

  return (
    <>
      <button
        onClick={() => setMobileOpen(true)}
        className="btn btn-outline btn-md w-full lg:hidden"
      >
        <SlidersHorizontal className="h-4 w-4" /> Filters {activeCount > 0 && `(${activeCount})`}
      </button>

      <aside className="hidden w-[240px] shrink-0 lg:block">{panel}</aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-[60] lg:hidden">
          <div className="absolute inset-0 bg-ink-950/50" onClick={() => setMobileOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-[86%] max-w-sm overflow-auto bg-white p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-base font-bold">Filters</h2>
              <button
                onClick={() => setMobileOpen(false)}
                className="grid h-8 w-8 place-items-center rounded-full bg-ink-50"
                aria-label="Close filters"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {panel}
            <button onClick={() => setMobileOpen(false)} className="btn btn-primary btn-md mt-6 w-full">
              Show {total} results
            </button>
          </div>
        </div>
      )}
    </>
  );
}

function FilterSection({ title, children }: { title: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(true);
  return (
    <div className="border-t border-ink-100 pt-4">
      <button
        onClick={() => setOpen((value) => !value)}
        className="mb-2.5 flex w-full items-center justify-between text-[12px] font-bold uppercase tracking-wider text-ink-900"
      >
        {title}
        <ChevronDown className={cn("h-3.5 w-3.5 text-ink-400 transition-transform", !open && "-rotate-90")} />
      </button>
      {open && children}
    </div>
  );
}

export function SortBar({ total }: { total: number }) {
  const router = useRouter();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();
  const sort = params.get("sort") ?? "relevance";

  function change(value: string) {
    const next = new URLSearchParams(params.toString());
    if (value === "relevance") next.delete("sort");
    else next.set("sort", value);
    next.delete("page");
    startTransition(() => router.push(`?${next.toString()}`, { scroll: false }));
  }

  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-ink-100 bg-white px-3.5 py-2.5">
      <p className="text-[12.5px] text-ink-500">
        <span className="font-semibold text-ink-900">{total}</span> results
        {pending && <Loader2 className="ml-2 inline h-3 w-3 animate-spin" />}
      </p>
      <div className="flex items-center gap-2">
        <label htmlFor="sort" className="text-[12px] font-medium text-ink-500">
          Sort by
        </label>
        <select
          id="sort"
          value={sort}
          onChange={(event) => change(event.target.value)}
          className="h-8 rounded-lg border border-ink-200 bg-white px-2 text-[12.5px] font-medium text-ink-800 focus:border-brand-500"
        >
          {SORT_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
