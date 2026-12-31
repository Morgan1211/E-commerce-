import { getProductById, hydrateProduct, listProducts } from "@/lib/services/catalog";
import { query } from "@/lib/db";
import { ok } from "@/lib/api";
import type { Product } from "@/lib/types";

/** GET /api/products?slugs=a,b,c  →  products for the wishlist page. */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const slugs = (searchParams.get("slugs") ?? "")
    .split(",")
    .map((slug) => slug.trim())
    .filter(Boolean)
    .slice(0, 60);

  if (slugs.length === 0) return ok({ products: [] });

  const placeholders = slugs.map(() => "?").join(",");
  const rows = query<Product & { images: string; highlights: string; specs: string; tags: string }>(
    `SELECT p.*, c.name AS category_name, c.slug AS category_slug
     FROM products p JOIN categories c ON c.id = p.category_id
     WHERE p.slug IN (${placeholders}) AND p.status = 'ACTIVE'`,
    slugs,
  );

  return ok({ products: rows.map((row) => hydrateProduct(row)).filter(Boolean) });
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  if (body.id) {
    const product = getProductById(Number(body.id));
    return ok({ product });
  }
  const result = listProducts({ q: body.q, perPage: 24 });
  return ok(result);
}
