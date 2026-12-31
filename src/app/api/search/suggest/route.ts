import { searchSuggestions } from "@/lib/services/catalog";
import { ok } from "@/lib/api";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const term = searchParams.get("q")?.slice(0, 80) ?? "";
  if (term.trim().length < 2) return ok({ suggestions: [] });
  return ok({ suggestions: searchSuggestions(term, 6) });
}
