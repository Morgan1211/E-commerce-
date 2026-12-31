import { existsSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

const SRC = pathToFileURL(path.join(process.cwd(), "src") + "/").href;

function tryResolve(base) {
  for (const suffix of [".ts", ".tsx", "/index.ts", "/index.tsx"]) {
    const candidate = new URL(base + suffix);
    if (existsSync(fileURLToPath(candidate))) return candidate.href;
  }
  return null;
}

export async function resolve(specifier, context, nextResolve) {
  // Path alias: "@/lib/..." -> "<cwd>/src/lib/..."
  if (specifier.startsWith("@/")) {
    const resolved = tryResolve(SRC + specifier.slice(2));
    if (resolved) return nextResolve(resolved, context);
  }

  // Extension-less relative imports inside the app's TypeScript files.
  if (specifier.startsWith(".") && !/\.[cm]?[jt]sx?$/.test(specifier) && context.parentURL) {
    const resolved = tryResolve(new URL(specifier, context.parentURL).href);
    if (resolved && resolved !== new URL(specifier, context.parentURL).href) return nextResolve(resolved, context);
  }

  return nextResolve(specifier, context);
}
