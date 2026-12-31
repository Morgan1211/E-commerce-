import type { Metadata } from "next";
import { ProductBrowser, type SearchParams } from "@/components/shop/product-browser";

export const metadata: Metadata = {
  title: "Shop all products",
  description: "Browse thousands of authentic products across tech, home, fashion, beauty and groceries.",
};

export const dynamic = "force-dynamic";

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const query = typeof params.q === "string" ? params.q : "";

  return (
    <ProductBrowser
      searchParams={params}
      title={query ? `Results for “${query}”` : "All products"}
      description={
        query
          ? "Refine your search with the filters on the left."
          : "Authentic products from verified sellers, delivered across Ghana by Ako riders."
      }
      eyebrow={query ? undefined : "The full catalogue"}
      breadcrumbs={[{ label: "All products" }]}
    />
  );
}
