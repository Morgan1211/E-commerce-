import type { MetadataRoute } from "next";
import { listCategories, listProducts } from "@/lib/services/catalog";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();

  const staticRoutes = [
    "",
    "/products",
    "/deals",
    "/cart",
    "/track",
    "/help",
    "/about",
    "/contact",
    "/legal/terms",
    "/legal/privacy",
    "/legal/returns",
    "/auth/login",
    "/auth/register",
  ].map((path) => ({
    url: `${siteUrl}${path}`,
    lastModified: now,
    changeFrequency: (path === "" ? "daily" : "weekly") as "daily" | "weekly",
    priority: path === "" ? 1 : 0.6,
  }));

  const categories = listCategories().map((category) => ({
    url: `${siteUrl}/category/${category.slug}`,
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: 0.8,
  }));

  const products = listProducts({ perPage: 500, includeDrafts: false }).products.map((product) => ({
    url: `${siteUrl}/product/${product.slug}`,
    lastModified: new Date(product.updated_at ?? now),
    changeFrequency: "weekly" as const,
    priority: 0.7,
  }));

  return [...staticRoutes, ...categories, ...products];
}
