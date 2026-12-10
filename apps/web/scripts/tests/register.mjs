// Test-only loader (no framework): lets `node --test` import the app's pure TypeScript modules.
// Node strips the types; this hook resolves extensionless / "@/..." specifiers and stubs "server-only".
import { register } from "node:module";
register("./hooks.mjs", import.meta.url);
