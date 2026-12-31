import type { Metadata } from "next";
import { LegalShell } from "@/components/info/legal-shell";

export const metadata: Metadata = { title: "Terms of service" };

export default function TermsPage() {
  return (
    <LegalShell
      current="/legal/terms"
      title="Terms of service"
      updated="1 December 2025"
      intro="These terms govern your use of Morgan Deals and any purchase you make from us. By creating an account or placing an order you accept them."
      sections={[
        {
          heading: "Using Morgan Deals",
          body: [
            "You must be at least 18 years old, or shopping with the consent of a parent or guardian, to place an order. You agree to provide accurate contact and delivery details so riders can reach you.",
            "You are responsible for keeping your account password private. Notify us immediately if you suspect unauthorised access to your account.",
          ],
        },
        {
          heading: "Products and pricing",
          body: [
            "Prices are shown in Ghana Cedis (GH₵) and include applicable taxes unless stated otherwise. We work hard to keep pricing accurate, but in the rare case of a pricing error we will contact you before processing the order so you can confirm or cancel.",
            "Product photography is representative. Accessories shown alongside a device are included only where the description explicitly says so.",
          ],
        },
        {
          heading: "Orders and payment",
          body: [
            "An order is confirmed when payment is authorised (or, for cash on delivery, when the order is accepted for dispatch). Payments are processed by Hubtel. Morgan Deals does not store full card numbers or mobile money PINs.",
            "We may refuse or cancel an order where stock is unavailable, where payment fails, or where we reasonably suspect fraud.",
          ],
        },
        {
          heading: "Delivery",
          body: [
            "Deliveries are fulfilled by our rider partner Ako. Estimated timelines are given in good faith but are not guaranteed; adverse weather, traffic and public holidays can delay delivery.",
            "Risk in the goods passes to you on delivery. Please inspect the parcel in front of the rider and report visible damage before signing.",
          ],
        },
        {
          heading: "Returns and refunds",
          body: [
            "Returns are governed by our Returns & Refunds policy, which forms part of these terms. Faulty goods are covered under Ghana's consumer protection rules and any manufacturer warranty.",
          ],
        },
        {
          heading: "Liability",
          body: [
            "To the extent permitted by law, our liability for any order is limited to the value of that order. We are not liable for indirect losses such as lost business profits.",
          ],
        },
        {
          heading: "Changes and governing law",
          body: [
            "We may update these terms from time to time; the version in force is the one published when you place your order. These terms are governed by the laws of the Republic of Ghana, and disputes are subject to the jurisdiction of the Ghanaian courts.",
          ],
        },
      ]}
    />
  );
}
