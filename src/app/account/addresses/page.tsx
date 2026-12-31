import { requireUser } from "@/lib/auth/session";
import { query } from "@/lib/db";
import { AddressManager } from "@/components/account/address-manager";
import type { Address } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function AddressesPage() {
  const user = await requireUser();
  const addresses = query<Address>(
    "SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC, id DESC",
    [user.id],
  );
  return <AddressManager addresses={addresses} />;
}
