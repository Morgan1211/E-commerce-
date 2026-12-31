import Image from "next/image";
import Link from "next/link";
import { Trash2 } from "lucide-react";
import { AdminPageHeader, Panel, TableShell, Td, Th } from "@/components/admin/ui";
import { CategoryForm } from "@/components/admin/forms";
import { listCategories } from "@/lib/services/catalog";
import { deleteCategoryAction } from "@/app/admin/actions";

export const dynamic = "force-dynamic";

export default function AdminCategoriesPage() {
  const categories = listCategories();

  return (
    <div>
      <AdminPageHeader
        title="Categories"
        description="Organise the storefront departments and their navigation order"
        breadcrumb={[{ label: "Admin", href: "/admin" }, { label: "Categories" }]}
      />

      <div className="grid gap-3 xl:grid-cols-[1fr_380px]">
        <Panel title="All categories" description={`${categories.length} active departments`}>
          <TableShell>
            <thead>
              <tr>
                <Th>Category</Th>
                <Th>Slug</Th>
                <Th>Products</Th>
                <Th>Order</Th>
                <Th />
              </tr>
            </thead>
            <tbody>
              {categories.map((category) => (
                <tr key={category.id} className="hover:bg-ink-50/50">
                  <Td>
                    <div className="flex items-center gap-2.5">
                      <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-lg border border-ink-100">
                        <Image src={category.image_url ?? "/images/placeholder.png"} alt="" fill sizes="36px" className="object-cover" />
                      </div>
                      <div>
                        <p className="font-medium text-ink-900">{category.name}</p>
                        <p className="line-clamp-1 max-w-[240px] text-[10px] text-ink-400">{category.description}</p>
                      </div>
                    </div>
                  </Td>
                  <Td className="font-mono text-[11px] text-ink-500">{category.slug}</Td>
                  <Td>{category.product_count ?? 0}</Td>
                  <Td>{category.sort_order}</Td>
                  <Td>
                    <div className="flex items-center gap-2">
                      <Link href={`/category/${category.slug}`} target="_blank" className="text-[11px] text-ink-500 hover:text-brand-600">
                        View
                      </Link>
                      <form action={deleteCategoryAction}>
                        <input type="hidden" name="id" value={category.id} />
                        <button className="text-ink-300 hover:text-rose-500" aria-label="Delete category">
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </form>
                    </div>
                  </Td>
                </tr>
              ))}
            </tbody>
          </TableShell>
        </Panel>

        <Panel title="Add category" description="New departments appear in the header navigation">
          <CategoryForm />
        </Panel>
      </div>
    </div>
  );
}
