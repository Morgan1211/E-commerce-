import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductBrowser, type SearchParams } from "@/components/shop/product-browser";
import { getCategoryBySlug } from "@/lib/services/catalog";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const category = getCategoryBySlug(slug);
  if (!category) return { title: "Category not found" };
  return {
    title: category.name,
    description: category.description ?? `Shop ${category.name} on Morgan Deals.`,
  };
}

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const { slug } = await params;
  const category = getCategoryBySlug(slug);
  if (!category) notFound();

  const query = await searchParams;

  return (
    <ProductBrowser
      searchParams={query}
      forcedCategory={category.slug}
      title={category.name}
      description={category.description ?? undefined}
      eyebrow="Department"
      breadcrumbs={[
        { label: "All products", href: "/products" },
        { label: category.name },
      ]}
    />
  );
}
