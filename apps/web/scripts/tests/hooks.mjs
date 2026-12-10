import { existsSync, statSync } from "node:fs";
import { dirname, join, resolve as presolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const SRC = presolve(dirname(fileURLToPath(import.meta.url)), "../../src");

function tryFile(base) {
  for (const cand of [base, base + ".ts", base + ".tsx", join(base, "index.ts")]) {
    if (existsSync(cand) && statSync(cand).isFile()) return pathToFileURL(cand).href;
  }
  return null;
}

export async function resolve(specifier, context, next) {
  if (specifier === "server-only") return { url: "data:text/javascript,export {}", shortCircuit: true };
  if (specifier.startsWith("@/")) {
    const u = tryFile(join(SRC, specifier.slice(2)));
    if (u) return { url: u, shortCircuit: true };
  }
  if ((specifier.startsWith("./") || specifier.startsWith("../")) && context.parentURL?.startsWith("file:")) {
    const u = tryFile(presolve(dirname(fileURLToPath(context.parentURL)), specifier));
    if (u) return { url: u, shortCircuit: true };
  }
  return next(specifier, context);
}
