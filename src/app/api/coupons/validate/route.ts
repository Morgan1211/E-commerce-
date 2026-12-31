import { fail, handleError, ok } from "@/lib/api";
import { findCoupon, priceCart, validateCoupon } from "@/lib/services/pricing";

export async function POST(request: Request) {
  try {
    const { code, items, deliveryMethod } = await request.json();
    if (!code) return fail("Enter a coupon code", 422);

    const coupon = findCoupon(String(code));
    if (!coupon) return fail("That coupon code is not valid", 404);

    const priced = priceCart(Array.isArray(items) ? items : [], {
      deliveryMethod: deliveryMethod ?? "standard",
    });
    const check = validateCoupon(coupon, priced.totals.subtotal);
    if (!check.valid) return fail(check.reason ?? "Coupon cannot be applied", 422);

    return ok({
      ok: true,
      code: coupon.code,
      description: coupon.description,
      type: coupon.type,
      discount: check.discount,
      message:
        coupon.type === "FREE_SHIPPING"
          ? "Free delivery applied to your order"
          : `Coupon applied — you save GH₵ ${check.discount.toFixed(2)}`,
    });
  } catch (error) {
    return handleError(error);
  }
}
