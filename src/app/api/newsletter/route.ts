import { execute } from "@/lib/db";
import { fail, handleError, ok } from "@/lib/api";
import { emailSchema } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const { email } = await request.json();
    const parsed = emailSchema.parse(email);
    execute("INSERT INTO newsletter_subscribers (email) VALUES (?) ON CONFLICT(email) DO NOTHING", [parsed]);
    return ok({ ok: true });
  } catch (error) {
    if (error instanceof Error && error.message.includes("email")) return fail("Enter a valid email address", 422);
    return handleError(error);
  }
}
