"use client";

import { useActionState, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ImagePlus, Loader2, Save } from "lucide-react";
import { saveProductAction, type ActionState } from "@/app/admin/actions";
import type { Category, Product } from "@/lib/types";

export function ProductForm({ product, categories }: { product?: Product | null; categories: Category[] }) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(saveProductAction, {});
  const [images, setImages] = useState<string>((product?.images ?? []).join("\n"));

  const previews = images
    .split(/[\n,]/)
    .map((value) => value.trim())
    .filter(Boolean)
    .slice(0, 5);

  return (
    <form action={formAction} className="grid gap-4 lg:grid-cols-[1fr_320px]">
      {product?.id && <input type="hidden" name="id" value={product.id} />}

      <div className="space-y-4">
        <section className="rounded-2xl border border-ink-100 bg-white p-5">
          <h2 className="font-display text-[13.5px] font-bold text-ink-900">Basic information</h2>
          <div className="mt-3 space-y-3">
            <Field label="Product name" htmlFor="name" required>
              <input id="name" name="name" defaultValue={product?.name} className="input" required placeholder="Apple iPhone 15 (128GB)" />
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="SKU" htmlFor="sku" required>
                <input id="sku" name="sku" defaultValue={product?.sku} className="input font-mono uppercase" required placeholder="PHN-IP15-128" />
              </Field>
              <Field label="URL slug" htmlFor="slug" hint="Leave blank to generate from the name">
                <input id="slug" name="slug" defaultValue={product?.slug} className="input font-mono" placeholder="apple-iphone-15" />
              </Field>
              <Field label="Brand" htmlFor="brand">
                <input id="brand" name="brand" defaultValue={product?.brand ?? ""} className="input" placeholder="Apple" />
              </Field>
              <Field label="Category" htmlFor="categoryId" required>
                <select id="categoryId" name="categoryId" defaultValue={product?.category_id ?? ""} className="input" required>
                  <option value="">Select category…</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <Field label="Short description" htmlFor="shortDescription" hint="Shown on product cards and search results">
              <input
                id="shortDescription"
                name="shortDescription"
                defaultValue={product?.short_description ?? ""}
                className="input"
                placeholder="48MP camera, Dynamic Island and USB-C"
                maxLength={300}
              />
            </Field>
            <Field label="Full description" htmlFor="description">
              <textarea
                id="description"
                name="description"
                defaultValue={product?.description ?? ""}
                className="input h-32 resize-y py-2.5"
                placeholder="Describe the product, what's in the box and who it's for…"
              />
            </Field>
            <Field label="Key features" htmlFor="highlights" hint="One per line — shown as ticked bullets">
              <textarea
                id="highlights"
                name="highlights"
                defaultValue={(product?.highlights ?? []).join("\n")}
                className="input h-24 resize-y py-2.5 font-mono text-[12px]"
                placeholder={"48MP camera\nA16 Bionic chip\nUSB-C charging"}
              />
            </Field>
          </div>
        </section>

        <section className="rounded-2xl border border-ink-100 bg-white p-5">
          <h2 className="font-display text-[13.5px] font-bold text-ink-900">Pricing & stock</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <Field label="Selling price (GH₵)" htmlFor="price" required>
              <input id="price" name="price" type="number" step="0.01" min="0.01" defaultValue={product?.price} className="input" required />
            </Field>
            <Field label="Compare-at price (GH₵)" htmlFor="comparePrice" hint="Shows a strikethrough + discount badge">
              <input id="comparePrice" name="comparePrice" type="number" step="0.01" min="0" defaultValue={product?.compare_price ?? ""} className="input" />
            </Field>
            <Field label="Cost price (GH₵)" htmlFor="costPrice" hint="Used for margin reporting">
              <input id="costPrice" name="costPrice" type="number" step="0.01" min="0" defaultValue={product?.cost_price ?? ""} className="input" />
            </Field>
            <Field label="Stock quantity" htmlFor="stock" required>
              <input id="stock" name="stock" type="number" min="0" defaultValue={product?.stock ?? 0} className="input" required />
            </Field>
            <Field label="Low stock threshold" htmlFor="lowStockThreshold">
              <input id="lowStockThreshold" name="lowStockThreshold" type="number" min="0" defaultValue={product?.low_stock_threshold ?? 5} className="input" />
            </Field>
            <Field label="Warranty" htmlFor="warranty">
              <input id="warranty" name="warranty" defaultValue={product?.warranty ?? ""} className="input" placeholder="1 year official warranty" />
            </Field>
          </div>
        </section>

        <section className="rounded-2xl border border-ink-100 bg-white p-5">
          <h2 className="font-display text-[13.5px] font-bold text-ink-900">Images</h2>
          <p className="mt-0.5 text-[11px] text-ink-400">
            One image URL per line. Use paths from /public (e.g. /images/products/apple-iphone-15-128gb-1.jpg)
            or any https URL.
          </p>
          <textarea
            name="images"
            value={images}
            onChange={(event) => setImages(event.target.value)}
            className="input mt-3 h-24 resize-y py-2.5 font-mono text-[11.5px]"
            placeholder={"/images/products/my-product-1.jpg\n/images/products/my-product-2.jpg"}
          />
          <div className="mt-3 flex gap-2">
            {previews.map((src) => (
              <div key={src} className="relative h-16 w-16 overflow-hidden rounded-lg border border-ink-100">
                <Image src={src} alt="" fill sizes="64px" className="object-contain p-1" />
              </div>
            ))}
            {previews.length === 0 && (
              <div className="flex h-16 w-16 items-center justify-center rounded-lg border border-dashed border-ink-200 text-ink-300">
                <ImagePlus className="h-5 w-5" />
              </div>
            )}
          </div>
        </section>
      </div>

      <aside className="space-y-3 lg:sticky lg:top-20 lg:self-start">
        <section className="rounded-2xl border border-ink-100 bg-white p-5">
          <h2 className="font-display text-[13.5px] font-bold text-ink-900">Publishing</h2>
          <div className="mt-3 space-y-3">
            <Field label="Status" htmlFor="status">
              <select id="status" name="status" defaultValue={product?.status ?? "ACTIVE"} className="input">
                <option value="ACTIVE">Active — visible in store</option>
                <option value="DRAFT">Draft — hidden</option>
                <option value="ARCHIVED">Archived</option>
              </select>
            </Field>
            <Field label="Seller" htmlFor="seller">
              <input id="seller" name="seller" defaultValue={product?.seller ?? "Morgan Deals"} className="input" />
            </Field>
            <div className="space-y-2 pt-1">
              <Toggle name="isFeatured" label="Featured product" defaultChecked={product?.is_featured === 1} />
              <Toggle name="isFlashSale" label="Flash sale deal" defaultChecked={product?.is_flash_sale === 1} />
              <Toggle name="freeShipping" label="Free shipping" defaultChecked={product?.free_shipping === 1} />
            </div>
          </div>

          {state.error && <p className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-[11.5px] text-rose-700">{state.error}</p>}
          {state.success && <p className="mt-3 rounded-lg bg-mint-50 px-3 py-2 text-[11.5px] text-mint-700">{state.success}</p>}

          <button type="submit" disabled={pending} className="btn btn-primary btn-md mt-4 w-full">
            {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            {product?.id ? "Save changes" : "Create product"}
          </button>
          <Link href="/admin/products" className="btn btn-ghost btn-sm mt-1.5 w-full">
            Cancel
          </Link>
        </section>

        <section className="rounded-2xl border border-ink-100 bg-ink-50/60 p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-ink-400">Tips</p>
          <ul className="mt-2 space-y-1.5 text-[11px] leading-4 text-ink-500">
            <li>• Products with 3+ images convert up to 25% better.</li>
            <li>• A compare-at price creates an automatic discount badge.</li>
            <li>• Flash sale items appear on the home page carousel.</li>
          </ul>
        </section>
      </aside>
    </form>
  );
}

function Field({
  label,
  htmlFor,
  children,
  hint,
  required,
}: {
  label: string;
  htmlFor: string;
  children: React.ReactNode;
  hint?: string;
  required?: boolean;
}) {
  return (
    <div>
      <label htmlFor={htmlFor} className="label">
        {label} {required && <span className="text-brand-500">*</span>}
      </label>
      {children}
      {hint && <p className="mt-1 text-[10.5px] text-ink-400">{hint}</p>}
    </div>
  );
}

function Toggle({ name, label, defaultChecked }: { name: string; label: string; defaultChecked?: boolean }) {
  return (
    <label className="flex items-center gap-2 text-[12px] text-ink-600">
      <input
        type="checkbox"
        name={name}
        defaultChecked={defaultChecked}
        className="h-3.5 w-3.5 rounded border-ink-300 text-brand-500 focus:ring-brand-500/30"
      />
      {label}
    </label>
  );
}
