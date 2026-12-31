import { query, queryOne } from "@/lib/db";
import type { Category, Product, Review } from "@/lib/types";

type RawProduct = Omit<Product, "highlights" | "specs" | "images" | "tags"> & {
  highlights: string;
  specs: string;
  images: string;
  tags: string;
};

export function hydrateProduct(row: RawProduct | null): Product | null {
  if (!row) return null;
  return {
    ...row,
    highlights: safeArray(row.highlights),
    images: safeArray(row.images),
    tags: safeArray(row.tags),
    specs: safeObject(row.specs),
  };
}

function safeArray(value: string | null | undefined): string[] {
  try {
    const parsed = JSON.parse(value ?? "[]");
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : [];
  } catch {
    return [];
  }
}

function safeObject(value: string | null | undefined): Record<string, string> {
  try {
    const parsed = JSON.parse(value ?? "{}");
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? (parsed as Record<string, string>) : {};
  } catch {
    return {};
  }
}

const BASE_SELECT = `SELECT p.*, c.name AS category_name, c.slug AS category_slug
  FROM products p JOIN categories c ON c.id = p.category_id`;

export interface ProductFilters {
  q?: string;
  category?: string;
  brand?: string[];
  minPrice?: number;
  maxPrice?: number;
  rating?: number;
  sort?: "relevance" | "newest" | "price-asc" | "price-desc" | "rating" | "best-selling" | "discount";
  page?: number;
  perPage?: number;
  featured?: boolean;
  flash?: boolean;
  inStock?: boolean;
  status?: string;
  includeDrafts?: boolean;
}

export interface ProductListResult {
  products: Product[];
  total: number;
  page: number;
  perPage: number;
  totalPages: number;
  priceBounds: { min: number; max: number };
  brands: string[];
}

export function listProducts(filters: ProductFilters = {}): ProductListResult {
  const {
    q,
    category,
    brand,
    minPrice,
    maxPrice,
    rating,
    sort = "relevance",
    page = 1,
    perPage = 24,
    featured,
    flash,
    inStock,
    status,
    includeDrafts = false,
  } = filters;

  const where: string[] = [];
  const params: Array<string | number> = [];

  if (!includeDrafts) where.push("p.status = 'ACTIVE'");
  else if (status) {
    where.push("p.status = ?");
    params.push(status);
  }

  if (q) {
    where.push("(p.name LIKE ? OR p.brand LIKE ? OR p.short_description LIKE ? OR p.tags LIKE ? OR p.sku LIKE ?)");
    const term = `%${q}%`;
    params.push(term, term, term, term, term);
  }
  if (category) {
    where.push("c.slug = ?");
    params.push(category);
  }
  if (brand && brand.length > 0) {
    where.push(`p.brand IN (${brand.map(() => "?").join(",")})`);
    params.push(...brand);
  }
  if (typeof minPrice === "number") {
    where.push("p.price >= ?");
    params.push(minPrice);
  }
  if (typeof maxPrice === "number") {
    where.push("p.price <= ?");
    params.push(maxPrice);
  }
  if (typeof rating === "number" && rating > 0) {
    where.push("p.rating_avg >= ?");
    params.push(rating);
  }
  if (featured) where.push("p.is_featured = 1");
  if (flash) where.push("p.is_flash_sale = 1");
  if (inStock) where.push("p.stock > 0");

  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";

  const orderSql = (() => {
    switch (sort) {
      case "newest":
        return "ORDER BY p.created_at DESC";
      case "price-asc":
        return "ORDER BY p.price ASC";
      case "price-desc":
        return "ORDER BY p.price DESC";
      case "rating":
        return "ORDER BY p.rating_avg DESC, p.rating_count DESC";
      case "best-selling":
        return "ORDER BY p.sold_count DESC";
      case "discount":
        return "ORDER BY (CASE WHEN p.compare_price > p.price THEN (p.compare_price - p.price) / p.compare_price ELSE 0 END) DESC";
      default:
        return "ORDER BY p.is_featured DESC, p.sold_count DESC";
    }
  })();

  const totalRow = queryOne<{ count: number }>(
    `SELECT COUNT(*) as count FROM products p JOIN categories c ON c.id = p.category_id ${whereSql}`,
    params,
  );
  const total = totalRow?.count ?? 0;
  const safePerPage = Math.min(Math.max(perPage, 1), 60);
  const safePage = Math.max(1, page);
  const offset = (safePage - 1) * safePerPage;

  const rows = query<RawProduct>(`${BASE_SELECT} ${whereSql} ${orderSql} LIMIT ? OFFSET ?`, [
    ...params,
    safePerPage,
    offset,
  ]);

  const bounds = queryOne<{ min: number; max: number }>(
    `SELECT MIN(price) as min, MAX(price) as max FROM products p JOIN categories c ON c.id = p.category_id ${whereSql}`,
    params,
  );

  const brandRows = query<{ brand: string }>(
    `SELECT DISTINCT p.brand as brand FROM products p JOIN categories c ON c.id = p.category_id
     ${whereSql ? `${whereSql} AND` : "WHERE"} p.brand IS NOT NULL ORDER BY p.brand ASC`,
    params,
  );

  return {
    products: rows.map((row) => hydrateProduct(row)!).filter(Boolean),
    total,
    page: safePage,
    perPage: safePerPage,
    totalPages: Math.max(1, Math.ceil(total / safePerPage)),
    priceBounds: { min: bounds?.min ?? 0, max: bounds?.max ?? 10000 },
    brands: brandRows.map((row) => row.brand),
  };
}

export function getProductBySlug(slug: string): Product | null {
  return hydrateProduct(
    queryOne<RawProduct>(`${BASE_SELECT} WHERE p.slug = ?`, [slug]),
  );
}

export function getProductById(id: number): Product | null {
  return hydrateProduct(queryOne<RawProduct>(`${BASE_SELECT} WHERE p.id = ?`, [id]));
}

export function getRelatedProducts(product: Product, limit = 8): Product[] {
  const rows = query<RawProduct>(
    `${BASE_SELECT} WHERE p.category_id = ? AND p.id != ? AND p.status = 'ACTIVE'
     ORDER BY p.sold_count DESC LIMIT ?`,
    [product.category_id, product.id, limit],
  );
  return rows.map((row) => hydrateProduct(row)!).filter(Boolean);
}

export function getProductReviews(productId: number): Review[] {
  return query<Review>(
    "SELECT * FROM reviews WHERE product_id = ? AND status = 'APPROVED' ORDER BY created_at DESC LIMIT 40",
    [productId],
  );
}

export function getRatingBreakdown(productId: number) {
  const rows = query<{ rating: number; count: number }>(
    "SELECT rating, COUNT(*) as count FROM reviews WHERE product_id = ? AND status = 'APPROVED' GROUP BY rating",
    [productId],
  );
  const breakdown = [5, 4, 3, 2, 1].map((star) => ({
    star,
    count: rows.find((row) => row.rating === star)?.count ?? 0,
  }));
  const total = breakdown.reduce((sum, item) => sum + item.count, 0);
  return { breakdown, total };
}

export function listCategories(): Category[] {
  return query<Category>(
    `SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id AND p.status = 'ACTIVE') as product_count
     FROM categories c WHERE c.is_active = 1 ORDER BY c.sort_order ASC`,
  );
}

export function getCategoryBySlug(slug: string): Category | null {
  return queryOne<Category>("SELECT * FROM categories WHERE slug = ? AND is_active = 1", [slug]);
}

export function getFlashDeals(limit = 8): Product[] {
  const rows = query<RawProduct>(
    `${BASE_SELECT} WHERE p.is_flash_sale = 1 AND p.status = 'ACTIVE' AND p.stock > 0
     ORDER BY p.flash_ends_at ASC LIMIT ?`,
    [limit],
  );
  return rows.map((row) => hydrateProduct(row)!).filter(Boolean);
}

export function getFeaturedProducts(limit = 8): Product[] {
  const rows = query<RawProduct>(
    `${BASE_SELECT} WHERE p.is_featured = 1 AND p.status = 'ACTIVE' ORDER BY p.sold_count DESC LIMIT ?`,
    [limit],
  );
  return rows.map((row) => hydrateProduct(row)!).filter(Boolean);
}

export function getTrendingProducts(limit = 8): Product[] {
  const rows = query<RawProduct>(
    `${BASE_SELECT} WHERE p.status = 'ACTIVE' ORDER BY p.sold_count DESC, p.rating_avg DESC LIMIT ?`,
    [limit],
  );
  return rows.map((row) => hydrateProduct(row)!).filter(Boolean);
}

export function getNewArrivals(limit = 8): Product[] {
  const rows = query<RawProduct>(
    `${BASE_SELECT} WHERE p.status = 'ACTIVE' ORDER BY p.created_at DESC LIMIT ?`,
    [limit],
  );
  return rows.map((row) => hydrateProduct(row)!).filter(Boolean);
}

export function searchSuggestions(term: string, limit = 6): Array<{ name: string; slug: string; image: string; price: number }> {
  if (!term.trim()) return [];
  const rows = query<RawProduct>(
    `${BASE_SELECT} WHERE p.status = 'ACTIVE' AND (p.name LIKE ? OR p.brand LIKE ? OR p.tags LIKE ?)
     ORDER BY p.sold_count DESC LIMIT ?`,
    [`%${term}%`, `%${term}%`, `%${term}%`, limit],
  );
  return rows.map((row) => {
    const product = hydrateProduct(row)!;
    return { name: product.name, slug: product.slug, image: product.images[0] ?? "", price: product.price };
  });
}

export function getAlsoBought(productId: number, limit = 6): Product[] {
  const rows = query<RawProduct>(
    `${BASE_SELECT} WHERE p.status = 'ACTIVE' AND p.id != ? AND p.category_id IN (
       SELECT category_id FROM products WHERE id = ?
     ) ORDER BY RANDOM() LIMIT ?`,
    [productId, productId, limit],
  );
  return rows.map((row) => hydrateProduct(row)!).filter(Boolean);
}
