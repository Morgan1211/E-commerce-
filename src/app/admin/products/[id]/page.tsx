import { notFound } from "next/navigation";
import { AdminPageHeader } from "@/components/admin/ui";
import { ProductForm } from "@/components/admin/product-form";
import { getProductById, listCategories } from "@/lib/services/catalog";

export const dynamic = "force-dynamic";

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const product = getProductById(Number(id));
  if (!product) notFound();
  const categories = listCategories();

  return (
    <div>
      <AdminPageHeader
        title={product.name}
        description={`SKU ${product.sku} · ${product.sold_count} sold · rating ${product.rating_avg}`}
        breadcrumb={[{ label: "Admin", href: "/admin" }, { label: "Products", href: "/admin/products" }, { label: product.sku }]}
      />
      <ProductForm product={product} categories={categories} />
    </div>
  );
}
