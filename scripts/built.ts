// Whether dist/ was built from the sources beside it. Tests and `npm run docs` run the built
// rules, so an old build would test, or document, code that is no longer there.
import { existsSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { PRESET_NAMES } from "./sources.ts";

/**
 * What `npm run build` reads: the rules, their data files, which name the presets, the
 * scripts that write the manifest, the preset configs and the bundles, and tsc's settings.
 * Add a script here when scripts/build-manifest.ts starts to import it. Not
 * scripts/biome.ts, which only formats what the build wrote.
 */
const SOURCES = [
  "src",
  "scripts/rules",
  "scripts/build-manifest.ts",
  "scripts/bundle.ts",
  "scripts/native-rules.ts",
  "scripts/rule-registry.ts",
  "scripts/rule-sources.ts",
  "scripts/sources.ts",
  "tsconfig.build.json",
  "tsconfig.json",
];

/** The files at or below `path` with one of `extensions`, and when each was last modified. */
function files(
  path: string,
  extensions: string[],
): { path: string; time: number }[] {
  if (!existsSync(path)) return [];
  const paths = statSync(path).isFile()
    ? [path]
    : readdirSync(path, { recursive: true, withFileTypes: true })
        .filter((f) => f.isFile())
        .map((f) => join(f.parentPath, f.name));
  return paths
    .filter((p) => extensions.some((e) => p.endsWith(e)))
    .map((p) => ({ path: p, time: statSync(p).mtimeMs }));
}

/**
 * What is wrong with a package folder's build, or undefined when it has each preset's
 * bundle, which the build writes last, and every built file is as new as every source.
 * Only the .js files of dist/ are looked at: the build writes each of them anew, but copies
 * a GritQL rule, and a copy can keep its source's time.
 */
export function buildProblem(packageRoot: string): string | undefined {
  const build = "run `npm run build` first";
  const built = files(join(packageRoot, "dist"), [".js"]);
  if (!built.length) return `dist/ is missing: ${build}`;
  const bundle = PRESET_NAMES.map((name) => `dist/bundles/${name}.js`).find(
    (path) => !existsSync(join(packageRoot, path)),
  );
  if (bundle) {
    return `${bundle} is missing, so the last build did not finish: ${build}`;
  }
  const oldest = Math.min(...built.map((f) => f.time));
  const newer = SOURCES.flatMap((source) =>
    files(join(packageRoot, source), [".ts", ".grit", ".json"]),
  ).find((f) => f.time > oldest);
  return newer
    ? `dist/ is older than ${relative(packageRoot, newer.path).replaceAll("\\", "/")}: ${build}`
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
