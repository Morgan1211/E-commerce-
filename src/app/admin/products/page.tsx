import Link from "next/link";
import Image from "next/image";
import { Archive, PlusCircle, Search } from "lucide-react";
import { AdminPageHeader, Panel, TableShell, Td, Th } from "@/components/admin/ui";
import { StatusPill } from "@/components/ui/status-pill";
import { listProducts } from "@/lib/services/catalog";
import { deleteProductAction, updateStockAction } from "@/app/admin/actions";
import { formatMoney } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string; status?: string }>;
}) {
  const params = await searchParams;
  const page = Number(params.page ?? 1);
  const result = listProducts({
    q: params.q,
    page,
    perPage: 20,
    includeDrafts: true,
    status: params.status,
    sort: "newest",
  });

  return (
    <div>
      <AdminPageHeader
        title="Products"
        description={`${result.total} products in the catalogue`}
        breadcrumb={[{ label: "Admin", href: "/admin" }, { label: "Products" }]}
        actions={
          <Link href="/admin/products/new" className="btn btn-primary btn-sm">
            <PlusCircle className="h-3.5 w-3.5" /> Add product
          </Link>
        }
      />

      <Panel>
        <form action="/admin/products" className="mb-3 flex items-center gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-400" />
            <input
              name="q"
              defaultValue={params.q ?? ""}
              placeholder="Search name, SKU, brand…"
              className="h-9 w-72 rounded-lg border border-ink-200 pl-9 pr-3 text-[12px]"
            />
          </div>
          <select name="status" defaultValue={params.status ?? ""} className="h-9 rounded-lg border border-ink-200 px-2 text-[12px]">
            <option value="">All statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="DRAFT">Draft</option>
            <option value="ARCHIVED">Archived</option>
          </select>
          <button className="btn btn-dark btn-sm">Filter</button>
        </form>

        <TableShell>
          <thead>
            <tr>
              <Th>Product</Th>
              <Th>Category</Th>
              <Th>Price</Th>
              <Th>Stock</Th>
              <Th>Status</Th>
              <Th>Flags</Th>
              <Th />
            </tr>
          </thead>
          <tbody>
            {result.products.map((product) => (
              <tr key={product.id} className="hover:bg-ink-50/50">
                <Td>
                  <Link href={`/admin/products/${product.id}`} className="flex items-center gap-2.5">
                    <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-lg border border-ink-100">
                      <Image src={product.images[0] ?? "/images/placeholder.png"} alt="" fill sizes="36px" className="object-contain p-1" />
                    </div>
                    <div className="min-w-0">
                      <p className="line-clamp-1 max-w-[240px] font-medium text-ink-900 hover:text-brand-600">{product.name}</p>
                      <p className="text-[10px] text-ink-400">{product.sku}</p>
                    </div>
                  </Link>
                </Td>
                <Td className="text-[11.5px]">{product.category_name}</Td>
                <Td>
                  <p className="font-semibold text-ink-900">{formatMoney(product.price)}</p>
                  {product.compare_price ? (
                    <p className="text-[10px] text-ink-400 line-through">{formatMoney(product.compare_price)}</p>
                  ) : null}
                </Td>
                <Td>
                  <form action={updateStockAction} className="flex items-center gap-1">
                    <input type="hidden" name="id" value={product.id} />
                    <input
                      name="stock"
                      type="number"
                      defaultValue={product.stock}
                      className={`h-8 w-16 rounded-md border px-1.5 text-[11.5px] ${
                        product.stock === 0 ? "border-rose-300 text-rose-600" : product.stock <= 5 ? "border-amber-300 text-amber-700" : "border-ink-200"
                      }`}
                    />
                    <button className="rounded-md bg-ink-100 px-1.5 py-1 text-[10px] font-semibold text-ink-600 hover:bg-ink-200">
                      Set
                    </button>
                  </form>
                </Td>
                <Td>
                  <StatusPill status={product.status} />
                </Td>
                <Td>
                  <div className="flex flex-wrap gap-1">
                    {product.is_featured === 1 && <span className="rounded bg-violet-50 px-1.5 py-0.5 text-[9px] font-bold text-violet-700">FEATURED</span>}
                    {product.is_flash_sale === 1 && <span className="rounded bg-brand-50 px-1.5 py-0.5 text-[9px] font-bold text-brand-700">FLASH</span>}
                    {product.free_shipping === 1 && <span className="rounded bg-mint-50 px-1.5 py-0.5 text-[9px] font-bold text-mint-700">FREE SHIP</span>}
                  </div>
                </Td>
                <Td>
                  <div className="flex items-center gap-2">
                    <Link href={`/admin/products/${product.id}`} className="text-[11.5px] font-semibold text-brand-600 hover:underline">
                      Edit
                    </Link>
                    <form action={deleteProductAction}>
                      <input type="hidden" name="id" value={product.id} />
                      <button className="text-ink-300 hover:text-rose-500" aria-label="Archive product">
                        <Archive className="h-3.5 w-3.5" />
                      </button>
                    </form>
                  </div>
                </Td>
              </tr>
            ))}
          </tbody>
        </TableShell>

        {result.totalPages > 1 && (
          <div className="mt-3 flex items-center justify-between text-[11.5px] text-ink-500">
            <span>Page {result.page} of {result.totalPages}</span>
            <div className="flex gap-2">
              {result.page > 1 && (
                <Link href={`/admin/products?page=${result.page - 1}${params.q ? `&q=${params.q}` : ""}`} className="btn btn-outline btn-sm">
                  Previous
                </Link>
              )}
              {result.page < result.totalPages && (
                <Link href={`/admin/products?page=${result.page + 1}${params.q ? `&q=${params.q}` : ""}`} className="btn btn-outline btn-sm">
                  Next
                </Link>
              )}
            </div>
          </div>
        )}
      </Panel>
    </div>
  );
}
