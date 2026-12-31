import { execute, queryOne } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { fail, handleError, ok, rateLimit, clientIp } from "@/lib/api";
import { reviewSchema } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const limit = rateLimit(`review:${clientIp(request)}`, 5, 60_000);
    if (!limit.allowed) return fail("You are reviewing too quickly. Please wait a moment.", 429);

    const body = await request.json();
    const data = reviewSchema.parse(body);

    const product = queryOne<{ id: number }>("SELECT id FROM products WHERE id = ?", [data.productId]);
    if (!product) return fail("Product not found", 404);

    const user = await getCurrentUser();
    const verified = user
      ? queryOne<{ id: number }>(
          `SELECT o.id FROM orders o
           JOIN order_items oi ON oi.order_id = o.id
           WHERE o.user_id = ? AND oi.product_id = ? AND o.payment_status = 'PAID' LIMIT 1`,
          [user.id, data.productId],
        )
      : null;

    execute(
      `INSERT INTO reviews (product_id, user_id, author_name, rating, title, body, status, verified_purchase)
       VALUES (?, ?, ?, ?, ?, ?, 'PENDING', ?)`,
      [
        data.productId,
        user?.id ?? null,
        user ? `${user.first_name} ${user.last_name}` : data.authorName,
        data.rating,
        data.title ?? null,
        data.body,
        verified ? 1 : 0,
      ],
    );

    return ok({ ok: true, message: "Thanks! Your review is awaiting moderation." }, { status: 201 });
  } catch (error) {
    return handleError(error);
  }
}
