import { execute, queryOne } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { hashPassword } from "@/lib/auth/password";
import { checkoutSchema } from "@/lib/validation";
import { fail, handleError, ok, rateLimit, clientIp } from "@/lib/api";
import { createOrder, getOrderByReference } from "@/lib/services/orders";

export async function POST(request: Request) {
  try {
    const limit = rateLimit(`checkout:${clientIp(request)}`, 12, 60_000);
    if (!limit.allowed) return fail("Too many checkout attempts. Please wait a moment.", 429);

    const body = await request.json();
    const data = checkoutSchema.parse(body);

    let user = await getCurrentUser();

    // Guest checkout with optional account creation.
    if (!user && data.createAccount && data.password) {
      const existing = queryOne<{ id: number }>("SELECT id FROM users WHERE email = ?", [data.customer.email]);
      if (!existing) {
        const hash = await hashPassword(data.password);
        const created = execute(
          `INSERT INTO users (email, password_hash, first_name, last_name, phone, role, status)
           VALUES (?, ?, ?, ?, ?, 'CUSTOMER', 'ACTIVE')`,
          [
            data.customer.email,
            hash,
            data.customer.name.split(" ")[0] ?? "Customer",
            data.customer.name.split(" ").slice(1).join(" ") || "—",
            data.customer.phone,
          ],
        );
        user = null;
        void created;
      }
    }

    const result = await createOrder({
      items: data.items,
      customer: data.customer,
      address: data.address,
      deliveryMethod: data.deliveryMethod,
      paymentChannel: data.paymentChannel,
      couponCode: data.couponCode ?? null,
      note: data.note ?? null,
      userId: user?.id ?? null,
    });

    if (!result.ok || !result.order) {
      return fail(result.errors?.join(" ") ?? "We could not place your order.", 422, {
        issues: result.errors ?? [],
      });
    }

    const order = getOrderByReference(result.order.reference)!;

    return ok(
      {
        ok: true,
        reference: order.reference,
        total: order.total,
        status: order.status,
        redirect: `/pay/${order.reference}`,
        message: result.message,
      },
      { status: 201 },
    );
  } catch (error) {
    return handleError(error);
  }
}
