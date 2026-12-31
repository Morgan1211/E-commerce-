import type { Metadata, Viewport } from "next";
import "@fontsource-variable/inter";
import "@fontsource-variable/plus-jakarta-sans";
import { Toaster } from "sonner";
import "./globals.css";
import { SiteHeader } from "@/components/layout/header";
import { SiteFooter } from "@/components/layout/footer";
import { StoreProvider } from "@/components/providers/store-provider";
import { CartDrawer } from "@/components/shop/cart-drawer";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Morgan Deals — Ghana's smartest place to shop",
    template: "%s · Morgan Deals",
  },
  description:
    "Shop authentic phones, laptops, home appliances, fashion and groceries on Morgan Deals. Secure Hubtel payments, fast Ako rider delivery across Ghana.",
  keywords: ["Morgan Deals", "online shopping Ghana", "buy phones Ghana", "Ghana ecommerce", "Kumasi online store"],
  openGraph: {
    type: "website",
    siteName: "Morgan Deals",
    title: "Morgan Deals — Ghana's smartest place to shop",
    description: "Authentic products, honest prices and same-day dispatch across Ghana.",
    images: [{ url: "/images/brand/hero-1.jpg", width: 1200, height: 630, alt: "Morgan Deals" }],
  },
  twitter: { card: "summary_large_image", title: "Morgan Deals", description: "Ghana's smartest place to shop" },
  icons: {
    icon: [{ url: "/favicon.svg", type: "image/svg+xml" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#0A0E14",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-white">
        <StoreProvider>
          <a
            href="#main"
            className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-ink-900 focus:px-4 focus:py-2 focus:text-sm focus:text-white"
          >
            Skip to content
          </a>
          <SiteHeader />
          <main id="main">{children}</main>
          <SiteFooter />
          <CartDrawer />
          <Toaster
            position="bottom-right"
            toastOptions={{
              style: {
                borderRadius: "14px",
                border: "1px solid #E7EAF0",
                fontFamily: "var(--font-body)",
                fontSize: "13px",
              },
            }}
          />
        </StoreProvider>
      </body>
    </html>
  );
}
