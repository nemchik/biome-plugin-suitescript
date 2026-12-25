// Whether dist/ was built from the src/ beside it. Tests and `npm run docs` run the built
// rules, so an old build would test, or document, code that is no longer there.
import { existsSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

/** When each file below `dir` with one of `extensions` was last modified. */
const times = (dir: string, extensions: string[]): number[] =>
  existsSync(dir)
    ? readdirSync(dir, { recursive: true, withFileTypes: true })
        .filter((f) => f.isFile() && extensions.some((e) => f.name.endsWith(e)))
        .map((f) => statSync(join(f.parentPath, f.name)).mtimeMs)
    : [];

/**
 * What is wrong with a package folder's build, or undefined when every built file is as
 * new as every source. Only the .js files of dist/ are looked at: the build writes each of
 * them anew, but copies a GritQL rule, and a copy can keep its source's time.
 */
export function buildProblem(packageRoot: string): string | undefined {
  const built = times(join(packageRoot, "dist"), [".js"]);
  if (!built.length) return "dist/ is missing: run `npm run build` first";
  const sources = times(join(packageRoot, "src"), [".ts", ".grit"]);
  return Math.min(...built) < Math.max(...sources)
    ? "dist/ is older than src/: run `npm run build` first"
    : undefined;
}

let checked: { problem: string | undefined } | undefined;

/** Throws when this checkout's build is stale. Looks once per process. */
export function requireBuild(): void {
  checked ??= {
    problem: buildProblem(fileURLToPath(new URL("../", import.meta.url))),
  };
  if (checked.problem) throw new Error(checked.problem);
}
