// Bundles a preset's compiled rules into the one file its config loads (ADR 0020): Biome
// loads every plugin file in a JavaScript realm of its own, on every thread, and that took
// most of a run's time. scripts/build-manifest.ts calls it.
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { rolldown } from "rolldown";

const root = fileURLToPath(new URL("../", import.meta.url));
const ENTRY = "bundled-rules";
const RUNTIME = "@biomejs/runtime/plugin";
const WALK = join(root, "dist/lib/walk.js");
/** The modules that get Biome's own runtime. The others get it through the walk. */
const ON_BIOME = [WALK, join(root, "dist/facts/rule.js")];

/**
 * Writes `dist/bundles/<name>.js`, which exports each rule under the name Biome gives the
 * rule's own file (`biome-plugin-suitescript/<rule>`), so findings and ignore comments
 * name it the same way. One more export, `biome-plugin-suitescript`, is first by name: it
 * walks the file for the rules not yet over facts (src/lib/walk.ts).
 */
export async function bundle(
  name: string,
  rules: readonly string[],
): Promise<void> {
  const build = await rolldown({
    cwd: root,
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
          // Biome provides the runtime.
          if (id === RUNTIME) {
            return ON_BIOME.includes(importer ?? "")
              ? { external: true, id }
              : WALK;
          }
          return importer === ENTRY ? join(root, id) : null;
        },
      },
    ],
  });
  await build.write({ file: `dist/bundles/${name}.js`, format: "esm" });
  await build.close();
}
