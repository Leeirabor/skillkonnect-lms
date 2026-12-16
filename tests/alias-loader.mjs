import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function withExtension(base) {
  return [`${base}.ts`, `${base}.tsx`, path.join(base, "index.ts")].find((item) => existsSync(item));
}

export async function resolve(specifier, context, nextResolve) {
  if (specifier.startsWith("@/")) {
    const found = withExtension(path.join(root, "src", specifier.slice(2)));
    if (found) return nextResolve(pathToFileURL(found).href, context);
  }
  try {
    return await nextResolve(specifier, context);
  } catch (error) {
    if (context.parentURL && (specifier.startsWith("./") || specifier.startsWith("../"))) {
      const found = withExtension(path.resolve(path.dirname(fileURLToPath(context.parentURL)), specifier));
      if (found) return nextResolve(pathToFileURL(found).href, context);
    }
    throw error;
  }
}
