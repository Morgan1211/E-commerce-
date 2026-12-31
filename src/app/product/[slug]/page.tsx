import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Check, Package, ShieldCheck, Truck } from "lucide-react";
import { ProductGallery } from "@/components/shop/product-gallery";
import { PurchasePanel } from "@/components/shop/purchase-panel";
import { ProductCard } from "@/components/shop/product-card";
import { ReviewsSection } from "@/components/shop/reviews-section";
import { SectionHeader } from "@/components/shop/section-header";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import {
  getProductBySlug,
  getProductReviews,
  getRatingBreakdown,
  getRelatedProducts,
} from "@/lib/services/catalog";
import { getCurrentUser } from "@/lib/auth/session";
import { getStoreConfig } from "@/lib/settings";
import { discountLabel, formatMoney } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const product = getProductBySlug(slug);
  if (!product) return { title: "Product not found" };
  return {
    title: product.name,
    description: product.short_description ?? `Buy ${product.name} on Morgan Deals.`,
    openGraph: {
      title: product.name,
      description: product.short_description ?? undefined,
      images: product.images[0] ? [{ url: product.images[0] }] : undefined,
    },
  };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = getProductBySlug(slug);
  if (!product || product.status !== "ACTIVE") notFound();

  const [reviews, related, user] = await Promise.all([
    Promise.resolve(getProductReviews(product.id)),
    Promise.resolve(getRelatedProducts(product, 4)),
    getCurrentUser(),
  ]);
  const { breakdown } = getRatingBreakdown(product.id);
  const config = getStoreConfig();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    image: product.images,
    description: product.short_description ?? product.description,
    brand: { "@type": "Brand", name: product.brand ?? "Morgan Deals" },
    aggregateRating:
      product.rating_count > 0
        ? { "@type": "AggregateRating", ratingValue: product.rating_avg, reviewCount: product.rating_count }
        : undefined,
    offers: {
      "@type": "Offer",
      priceCurrency: "GHS",
      price: product.price,
      availability: product.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    },
  };

  return (
    <div className="container-page py-5">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <Breadcrumbs
        items={[
          { label: "All products", href: "/products" },
          {
            label: product.category_name ?? "Category",
            href: `/category/${product.category_slug}`,
          },
          { label: product.name },
        ]}
      />

      <div className="mt-4 grid gap-8 lg:grid-cols-[minmax(0,1fr)_400px]">
        <div className="min-w-0">
          <div className="grid gap-6 sm:grid-cols-[minmax(0,380px)_1fr] lg:grid-cols-1 xl:grid-cols-[minmax(0,380px)_1fr]">
            <ProductGallery
              images={product.images}
              name={product.name}
              badge={discountLabel(product.price, product.compare_price)}
            />

            <div className="hidden xl:block">
              <div className="rounded-2xl border border-ink-100 bg-white p-4">
                <p className="text-[12px] font-bold uppercase tracking-wider text-ink-400">Quick overview</p>
                <ul className="mt-3 space-y-2.5">
                  {product.highlights.slice(0, 5).map((highlight) => (
                    <li key={highlight} className="flex gap-2 text-[13px] leading-5 text-ink-600">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-mint-500" />
                      {highlight}
                    </li>
                  ))}
                </ul>
                {Object.keys(product.specs).length > 0 && (
                  <div className="mt-4 border-t border-ink-100 pt-3">
                    {Object.entries(product.specs)
                      .slice(0, 4)
                      .map(([key, value]) => (
                        <div key={key} className="flex justify-between gap-3 py-1 text-[12px]">
                          <span className="text-ink-400">{key}</span>
                          <span className="text-right font-medium text-ink-700">{value}</span>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Description */}
          <section className="mt-8">
            <h2 className="font-display text-lg font-extrabold text-ink-900">Product details</h2>
            <p className="mt-2 text-[13.5px] leading-7 text-ink-600">{product.description ?? product.short_description}</p>

            {product.highlights.length > 0 && (
              <div className="mt-5 rounded-2xl border border-ink-100 bg-ink-50/50 p-4">
                <p className="mb-2.5 text-[12px] font-bold uppercase tracking-wider text-ink-500">
                  Key features
                </p>
                <ul className="grid gap-2 sm:grid-cols-2">
                  {product.highlights.map((highlight) => (
                    <li key={highlight} className="flex gap-2 text-[13px] leading-5 text-ink-700">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-500" />
                      {highlight}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {Object.keys(product.specs).length > 0 && (
              <div className="mt-5 overflow-hidden rounded-2xl border border-ink-100">
                <table className="w-full text-[13px]">
                  <tbody>
                    {Object.entries(product.specs).map(([key, value], index) => (
                      <tr key={key} className={index % 2 === 0 ? "bg-white" : "bg-ink-50/60"}>
                        <th scope="row" className="w-1/3 px-4 py-2.5 text-left font-medium text-ink-500">
                          {key}
                        </th>
                        <td className="px-4 py-2.5 text-ink-800">{value}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="mt-5 flex flex-wrap gap-3">
              {[
                { icon: Truck, label: "Ako rider delivery", sub: "Tracked in real time" },
                { icon: ShieldCheck, label: "Hubtel secured", sub: "MoMo · Card · COD" },
                { icon: Package, label: "7-day returns", sub: "No-hassle process" },
              ].map((item) => (
                <div key={item.label} className="flex items-center gap-2.5 rounded-xl border border-ink-100 px-3.5 py-2.5">
                  <item.icon className="h-4 w-4 text-brand-500" />
                  <div>
                    <p className="text-[12px] font-semibold text-ink-900">{item.label}</p>
                    <p className="text-[10.5px] text-ink-400">{item.sub}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <div className="mt-10 border-t border-ink-100 pt-8">
            <ReviewsSection
              productId={product.id}
              reviews={reviews}
              ratingAvg={product.rating_avg}
              ratingCount={product.rating_count}
              breakdown={breakdown}
              isLoggedIn={Boolean(user)}
              userName={user ? `${user.first_name} ${user.last_name}` : undefined}
            />
          </div>
        </div>

        {/* Sticky purchase column */}
        <aside className="lg:sticky lg:top-32 lg:self-start">
          <PurchasePanel product={product} freeShippingThreshold={config.freeShippingThreshold} />
        </aside>
      </div>

      {related.length > 0 && (
        <section className="mt-14">
          <SectionHeader
            eyebrow="You might also like"
            title="Similar products"
            href={`/category/${product.category_slug}`}
            action={
              <Link
                href={`/category/${product.category_slug}`}
                className="hidden items-center gap-1 text-[13px] font-semibold text-ink-600 hover:text-brand-600 sm:flex"
              >
                {formatMoney(product.price, { decimals: false })} and up <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            }
          />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
