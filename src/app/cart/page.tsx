import type { Metadata } from "next";
import { CartView } from "@/components/shop/cart-view";
import { getStoreConfig } from "@/lib/settings";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";

export const metadata: Metadata = { title: "Shopping cart" };

export default function CartPage() {
  const config = getStoreConfig();
  return (
    <div>
      <div className="container-page pt-5">
        <Breadcrumbs items={[{ label: "Cart" }]} />
      </div>
      <CartView freeShippingThreshold={config.freeShippingThreshold} standardFee={config.standardFee} />
    </div>
  );
}
