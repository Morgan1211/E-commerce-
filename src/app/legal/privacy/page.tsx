import type { Metadata } from "next";
import { LegalShell } from "@/components/info/legal-shell";

export const metadata: Metadata = { title: "Privacy policy" };

export default function PrivacyPage() {
  return (
    <LegalShell
      current="/legal/privacy"
      title="Privacy policy"
      updated="1 December 2025"
      intro="Morgan Deals collects the minimum information needed to sell, deliver and support your orders. This policy explains what we hold, why, and how you can control it."
      sections={[
        {
          heading: "What we collect",
          body: [
            "Account details you give us: name, email address, phone number and password (stored as a one-way hash, never in plain text).",
            "Order details: items purchased, delivery address, order notes, and the payment channel used. We never store full card numbers, CVV codes or mobile money PINs — those stay with Hubtel.",
            "Technical data: IP address and basic device information used to secure the site and prevent abuse.",
          ],
        },
        {
          heading: "How we use it",
          body: [
            "To process payments, pick, pack and dispatch your orders, and to send delivery updates by SMS, email or push notification.",
            "To provide customer support, handle returns, and defend against fraudulent orders.",
            "To improve the storefront — for example understanding which categories are popular.",
          ],
        },
        {
          heading: "Sharing with partners",
          body: [
            "Payment information is shared with Hubtel, our licensed payment processor, only to the extent required to collect payment.",
            "Delivery details (name, phone number and address) are shared with Ako so a rider can complete your delivery. Ako is contractually restricted from using this data for any other purpose.",
            "We never sell your personal data to third parties.",
          ],
        },
        {
          heading: "Cookies",
          body: [
            "We use strictly necessary cookies to keep you signed in and to remember your cart and wishlist. We do not use third-party advertising cookies on this store.",
          ],
        },
        {
          heading: "Data retention",
          body: [
            "Order records are kept for seven years to comply with tax and accounting requirements. Account data is kept while your account is active; you may ask us to delete it at any time, subject to the order-record obligation.",
          ],
        },
        {
          heading: "Your rights",
          body: [
            "You can access, correct or delete your personal data, withdraw marketing consent, and request a copy of what we hold. Email support@morgandeals.com and we will respond within 30 days.",
            "If you believe your data has been mishandled you may complain to Ghana's Data Protection Commission.",
          ],
        },
      ]}
    />
  );
}
