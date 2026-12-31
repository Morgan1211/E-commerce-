import { AdminPageHeader } from "@/components/admin/ui";
import { ProductForm } from "@/components/admin/product-form";
import { listCategories } from "@/lib/services/catalog";

export const dynamic = "force-dynamic";

export default function NewProductPage() {
  const categories = listCategories();
  return (
    <div>
      <AdminPageHeader
        title="Add product"
        description="Create a new listing — it goes live immediately when status is Active."
        breadcrumb={[{ label: "Admin", href: "/admin" }, { label: "Products", href: "/admin/products" }, { label: "New" }]}
      />
      <ProductForm categories={categories} />
    </div>
  );
}
