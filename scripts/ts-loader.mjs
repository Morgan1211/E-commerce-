// Minimal resolve hook so scripts/seed.ts can import the app's TypeScript
// modules directly (their internal imports are extension-less).
import { register } from "node:module";


register(new URL("./ts-resolve-hooks.mjs", import.meta.url));
