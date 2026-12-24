// Bundles a preset's compiled rules into the one file its config loads (ADR 0020): Biome
// starts a JavaScript engine for every plugin file, on every thread, and that took most
// of a run's time. scripts/build-manifest.ts calls it.
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { rolldown } from "rolldown";

const root = fileURLToPath(new URL("../", import.meta.url));
const ENTRY = "bundled-rules";

/**
 * Writes `dist/bundles/<name>.js`, which exports each rule under the name Biome gives the
 * rule's own file (`biome-plugin-suitescript/<rule>`), so findings and ignore comments
 * name it the same way.
 */
export async function bundle(
  name: string,
  rules: readonly string[],
): Promise<void> {
  const build = await rolldown({
    cwd: root,
    // Biome provides the runtime.
    external: ["@biomejs/runtime/plugin"],
    input: ENTRY,
    // What rolldown warns about, such as an import it cannot find, must not ship.
    onLog(_level, log) {
      throw new Error(`Bundling ${name}: ${log.message}`);
    },
    plugins: [
      {
        load: (id) =>
          id === ENTRY
            ? rules
                .map(
                  (rule) =>
                    `export { ${rule} as "biome-plugin-suitescript/${rule}" } from "./dist/rules/${rule}.js";`,
                )
                .join("\n")
            : null,
        name: ENTRY,
        resolveId: (id, importer) =>
          id === ENTRY ? id : importer === ENTRY ? join(root, id) : null,
      },
    ],
  });
  await build.write({ file: `dist/bundles/${name}.js`, format: "esm" });
  await build.close();
}
