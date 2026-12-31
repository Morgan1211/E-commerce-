import { NextRequest } from "next/server";
import { z } from "zod";
import { execute } from "@/lib/db";
import { clientIp, fail, handleError, ok, rateLimit } from "@/lib/api";

const schema = z.object({
  name: z.string().trim().min(2, "Please tell us your name").max(80),
  email: z.string().trim().email("Enter a valid email address"),
  phone: z.string().trim().max(30).optional(),
  topic: z.string().trim().max(60).optional(),
  message: z.string().trim().min(10, "Please add a few more details").max(2000),
});

export async function POST(request: NextRequest) {
  try {
    const ip = clientIp(request);
    if (!rateLimit(`contact:${ip}`, 5, 60_000)) return fail("Too many messages. Try again shortly.", 429);

    const body = await request.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Invalid submission", 422);

    const { name, email, phone, topic, message } = parsed.data;
    execute(
      "INSERT INTO contact_messages (name, email, phone, topic, message) VALUES (?, ?, ?, ?, ?)",
      [name, email, phone ?? "", topic ?? "General", message],
    );

    return ok({
      message: "Thanks for reaching out — our team replies within one business day.",
    });
  } catch (error) {
    return handleError(error);
  }
}
