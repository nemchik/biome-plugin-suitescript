// Bundles a preset's compiled rules into the one file its config loads (ADR 0020): Biome
// loads every plugin file in a JavaScript realm of its own, on every thread, and that took
// most of a run's time. scripts/build-manifest.ts calls it.
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { rolldown } from "rolldown";

const root = fileURLToPath(new URL("../", import.meta.url));
const ENTRY = "bundled-rules";
const RUNTIME = "@biomejs/runtime/plugin";

/**
 * Writes `dist/bundles/<name>.js`, which exports each rule under the name Biome gives the
 * rule's own file (`biome-plugin-suitescript/<rule>`), so findings and ignore comments
 * name it the same way. One more export, `biome-plugin-suitescript`, is first by name: it
 * walks the file for all of them (src/lib/walk.ts). `npm run speed` bundles a list of rules
 * from another built package, `packageRoot`, or to another `file`. It does so with 2.2.0,
 * which has `dist/lib/walk.js`, so keep this form for it when the shared walk is removed.
 */
export async function bundle(
  name: string,
  rules: readonly string[],
  packageRoot: string = root,
  file: string = join(packageRoot, `dist/bundles/${name}.js`),
): Promise<void> {
  const walk = join(packageRoot, "dist/lib/walk.js");
  const build = await rolldown({
    cwd: packageRoot,
    input: ENTRY,
    // A bundle that rolldown has anything to say about must not ship.
    onLog(_level, log) {
      throw new Error(`Bundling ${name}: ${log.message}`);
    },
    plugins: [
      {
        load: (id) =>
          id === ENTRY
            ? [
                'import { together } from "./dist/lib/walk.js";',
                ...rules.map(
                  (rule) =>
                    `import { ${rule} } from "./dist/rules/${rule}.js";`,
                ),
                `const [walk, ${rules.map((rule) => `${rule}_`)}] = together([${rules}]);`,
                'export { walk as "biome-plugin-suitescript" };',
                ...rules.map(
                  (rule) =>
                    `export { ${rule}_ as "biome-plugin-suitescript/${rule}" };`,
                ),
              ].join("\n")
            : null,
        name: ENTRY,
        resolveId(id, importer) {
          if (id === ENTRY) return id;
          // Biome provides the runtime, and the rules get it through the walk.
          if (id === RUNTIME) {
            return importer === walk ? { external: true, id } : walk;
          }
          return importer === ENTRY ? join(packageRoot, id) : null;
        },
      },
    ],
  });
  await build.write({ file, format: "esm" });
  await build.close();
}
