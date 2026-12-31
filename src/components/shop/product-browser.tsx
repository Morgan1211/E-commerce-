import { ProductCard } from "./product-card";
import { FilterSidebar, SortBar } from "./filters";
import { Pagination } from "./pagination";
import { EmptyState } from "@/components/ui/empty-state";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { listCategories, listProducts } from "@/lib/services/catalog";
import { SearchX } from "lucide-react";

export type SearchParams = Record<string, string | string[] | undefined>;

function asArray(value: string | string[] | undefined): string[] {
  if (!value) return [];
  return Array.isArray(value) ? value : [value];
}

export function ProductBrowser({
  searchParams,
  title,
  description,
  breadcrumbs,
  forcedCategory,
  eyebrow,
}: {
  searchParams: SearchParams;
  title: string;
  description?: string;
  breadcrumbs?: Array<{ label: string; href?: string }>;
  forcedCategory?: string;
  eyebrow?: string;
}) {
  const q = typeof searchParams.q === "string" ? searchParams.q : undefined;
  const category = forcedCategory ?? (typeof searchParams.category === "string" ? searchParams.category : undefined);
  const brands = asArray(searchParams.brand);
  const min = searchParams.min ? Number(searchParams.min) : undefined;
  const max = searchParams.max ? Number(searchParams.max) : undefined;
  const rating = searchParams.rating ? Number(searchParams.rating) : undefined;
  const sort = (searchParams.sort as "relevance" | undefined) ?? "relevance";
  const page = searchParams.page ? Number(searchParams.page) : 1;

  const result = listProducts({
    q,
    category,
    brand: brands,
    minPrice: Number.isFinite(min) ? min : undefined,
    maxPrice: Number.isFinite(max) ? max : undefined,
    rating: Number.isFinite(rating) ? rating : undefined,
    sort,
    page: Number.isFinite(page) ? page : 1,
    perPage: 24,
  });

  const categories = listCategories();

  return (
    <div className="container-page py-5">
      {breadcrumbs && <Breadcrumbs items={breadcrumbs} />}

      <div className="mb-5 mt-3 flex flex-wrap items-end justify-between gap-3">
        <div>
          {eyebrow && (
            <p className="mb-1 text-[11px] font-bold uppercase tracking-[0.18em] text-brand-600">{eyebrow}</p>
          )}
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink-900 sm:text-[30px]">
            {title}
          </h1>
          {description && <p className="mt-1 max-w-2xl text-[13px] text-ink-500">{description}</p>}
        </div>
        {q && (
          <p className="rounded-full bg-ink-50 px-3.5 py-1.5 text-[12px] text-ink-600">
            Search results for <span className="font-semibold text-ink-900">“{q}”</span>
          </p>
        )}
      </div>

      <div className="flex flex-col gap-6 lg:flex-row">
        <FilterSidebar
          categories={categories.map((item) => ({
            name: item.name,
            slug: item.slug,
            product_count: item.product_count,
          }))}
          brands={result.brands}
          priceBounds={result.priceBounds}
          total={result.total}
          activeCategory={category}
        />

        <div className="min-w-0 flex-1">
          <SortBar total={result.total} />

          {result.products.length === 0 ? (
            <EmptyState
              icon={SearchX}
              title="No products matched your filters"
              description="Try removing a filter or searching for something else — we add new stock every week."
              actionLabel="Browse all products"
              actionHref="/products"
            />
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
                {result.products.map((product, index) => (
                  <ProductCard key={product.id} product={product} priority={index < 4} />
                ))}
              </div>
              <Pagination
                page={result.page}
                totalPages={result.totalPages}
                baseParams={{ ...searchParams, category: forcedCategory }}
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
