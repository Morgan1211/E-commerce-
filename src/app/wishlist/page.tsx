import type { Metadata } from "next";
import { WishlistView } from "@/components/shop/wishlist-view";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";

export const metadata: Metadata = { title: "My wishlist" };

export default function WishlistPage() {
  return (
    <div>
      <div className="container-page pt-5">
        <Breadcrumbs items={[{ label: "Wishlist" }]} />
      </div>
      <WishlistView />
    </div>
  );
}
