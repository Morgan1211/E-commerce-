import { handleError, ok } from "@/lib/api";
import { priceCart, type DeliveryMethod } from "@/lib/services/pricing";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const items = Array.isArray(body.items) ? body.items : [];
    const result = priceCart(items, {
      couponCode: body.couponCode ?? null,
      deliveryMethod: (body.deliveryMethod as DeliveryMethod) ?? "standard",
    });
    return ok({
      totals: result.totals,
      errors: result.errors,
      coupon: result.coupon
        ? { code: result.coupon.code, type: result.coupon.type, value: result.coupon.value }
        : null,
      lines: result.lines.map((line) => ({
        productId: line.product.id,
        name: line.product.name,
        price: line.unitPrice,
        quantity: line.quantity,
        stock: line.product.stock,
        lineTotal: line.lineTotal,
      })),
    });
  } catch (error) {
    return handleError(error);
  }
}
