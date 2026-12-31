import type { Metadata } from "next";
import { LegalShell } from "@/components/info/legal-shell";

export const metadata: Metadata = { title: "Returns & refunds" };

export default function ReturnsPage() {
  return (
    <LegalShell
      current="/legal/returns"
      title="Returns & refunds"
      updated="1 December 2025"
      intro="If something is not right, we will make it right. Unused items can be returned within 7 days of delivery; faulty electronics are covered for 14 days."
      sections={[
        {
          heading: "What can be returned",
          body: [
            "Unused items in their original packaging with all seals, tags and accessories intact, within 7 days of delivery.",
            "Faulty electronics within 14 days of delivery, regardless of whether the box has been opened — provided the fault is not accidental damage.",
            "Wrong or damaged items reported within 48 hours of delivery, at no cost to you.",
          ],
        },
        {
          heading: "What cannot be returned",
          body: [
            "Opened cosmetics, personal care items, underwear, and perishable groceries.",
            "Items personalised or made to your specification.",
            "Software, gift cards and digital codes once the seal is broken.",
          ],
        },
        {
          heading: "How to start a return",
          body: [
            "Open your account, select the order and choose Request return. Alternatively call or WhatsApp our support team with your order reference.",
            "An Ako rider collects the item from your address. Collection is free where the item is faulty, damaged or incorrect; otherwise a standard delivery fee applies.",
          ],
        },
        {
          heading: "Refund timelines",
          body: [
            "Once the returned item passes inspection (usually within 24 hours of collection), we issue a refund to your original payment method.",
            "Mobile money refunds are typically instant. Card refunds arrive within 3–5 business days depending on your bank. Cash-on-delivery orders are refunded by mobile money.",
          ],
        },
        {
          heading: "Exchanges",
          body: [
            "Prefer a replacement? Ask for an exchange instead of a refund. If the replacement costs more, you pay the difference; if it costs less, we refund the balance.",
          ],
        },
        {
          heading: "Warranty claims",
          body: [
            "Products with a manufacturer warranty are serviced through the authorised service centre. Bring your order reference and the warranty card, and we will coordinate the repair or replacement on your behalf.",
          ],
        },
      ]}
    />
  );
}
