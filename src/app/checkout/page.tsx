import type { Metadata } from "next";
import { CheckoutForm } from "@/components/shop/checkout-form";
import { getCurrentUser } from "@/lib/auth/session";
import { query } from "@/lib/db";
import { getStoreConfig } from "@/lib/settings";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import type { Address } from "@/lib/types";

export const metadata: Metadata = { title: "Checkout" };
export const dynamic = "force-dynamic";

export default async function CheckoutPage() {
  const user = await getCurrentUser();
  const addresses = user
    ? query<Address>("SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC, id DESC LIMIT 4", [user.id])
    : [];
  const config = getStoreConfig();

  return (
    <div>
      <div className="container-page pt-5">
        <Breadcrumbs items={[{ label: "Cart", href: "/cart" }, { label: "Checkout" }]} />
      </div>
      <CheckoutForm
        user={
          user
            ? { id: user.id, firstName: user.first_name, lastName: user.last_name, email: user.email, phone: user.phone }
            : null
        }
        addresses={addresses}
        fees={{ standard: config.standardFee, express: config.expressFee }}
        freeShippingThreshold={config.freeShippingThreshold}
        storeName={config.storeName}
        storeAddress={config.address}
      />
    </div>
  );
}
