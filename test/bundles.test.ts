// Each config loads its preset's rules from one bundled file (ADR 0020, scripts/bundle.ts).
// A bundle must hold the preset's rules, report what the rules' own files report, and
// leave a rule added by name and an ignore comment working as they do without it.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";
import { parseSync } from "oxc-parser";
import { FIXTURES, lint, lintProject } from "../scripts/diagnostics.ts";
import { PRESET_NAMES } from "../scripts/sources.ts";
import { rule } from "./helpers.ts";

const root = new URL("../", import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root), "utf8");
const { presets } = (
  JSON.parse(read("biome-manifest.json")) as {
    plugins: { presets: Record<string, string[]> };
  }
).plugins;

/** The plugin entries of a config. */
const plugins = (config: string) =>
  (
    JSON.parse(read(`configs/${config}.json`)) as {
      plugins: (string | { path: string; resolutionKind?: string })[];
    }
  ).plugins;

for (const name of PRESET_NAMES) {
  test(`configs/${name} loads one bundle, which exports the rules of its preset`, () => {
    const names = presets[name] ?? [];
    assert.ok(names.length > 0);
    assert.deepEqual(plugins(name), [
      { path: `../dist/bundles/${name}.js`, resolutionKind: "config" },
    ]);
    // Read, not imported: Biome's runtime does not load in Node.
    const file = `dist/bundles/${name}.js`;
    const { errors, module } = parseSync(file, read(file));
    assert.deepEqual(errors, []);
    const exported = module.staticExports.flatMap(({ entries }) =>
      entries.map(({ exportName }) => exportName.name ?? ""),
    );
    // The first export by name walks the file for the rules not over facts (src/lib/walk.ts).
    assert.deepEqual(
      exported.sort(),
      ["biome-plugin-suitescript", ...rule(...names)].sort(),
    );
    // Biome provides the runtime, and nothing else is there for a consumer.
    assert.deepEqual(
      module.staticImports.map(({ moduleRequest }) => moduleRequest.value),
      ["@biomejs/runtime/plugin"],
    );
  });
}

// Every test at once: lint() bounds how many Biome processes run.
describe("concurrent", { concurrency: true }, () => {
  for (const name of PRESET_NAMES) {
    test(`configs/${name} reports on every fixture what the rules' own files report`, async () => {
      const [bundled, each] = await Promise.all([
        lint([], FIXTURES, { extend: [name] }),
        lint(rule(...(presets[name] ?? [])), FIXTURES),
      ]);
      assert.ok(each.length > 0);
      assert.deepEqual(bundled, each);
    });
  }

  test("an opt-in rule added by name beside a config reports, and only where its includes say", async () => {
    // One rule of each engine: src/lib/file.ts, and the facts of src/facts/.
    const added = ["noHardcodedSecrets", "noPublicFileUpload"];
    for (const name of added) assert.ok(!presets.strict?.includes(name));
    const script =
      'define(["N/nope"], (nope) => {\n  const password = "x";\n  nope.isOnline = true;\n});\n';
    const reported = async (plugins: unknown[]) =>
      (
        await lintProject(
          JSON.stringify({
            extends: ["biome-plugin-suitescript/configs/minimal"],
            plugins,
          }),
          { "client/a.js": script, "server/a.js": script },
        )
      ).map((d) => `${d.file}:${d.line}`);
    const bundled = ["client/a.js:1", "server/a.js:1"];
    const [none, all, included] = await Promise.all([
      reported([]),
      reported(rule(...added)),
      reported(
        rule(...added).map((path) => ({ includes: ["client/**"], path })),
      ),
    ]);
    assert.deepEqual(none, bundled);
    assert.deepEqual(all, [
      "client/a.js:1",
      "client/a.js:2",
      "client/a.js:3",
      "server/a.js:1",
      "server/a.js:2",
      "server/a.js:3",
    ]);
    assert.deepEqual(included, [
      "client/a.js:1",
      "client/a.js:2",
      "client/a.js:3",
      "server/a.js:1",
    ]);
  });

  // README, "Choosing what to enforce", and the adoption guide, step 2.
  // A rule of each engine: src/lib/file.ts, and the facts of src/facts/.
  for (const [name, define, message] of [
    [
      "noUnknownModuleDependency",
      'define(["N/nope"], () => {});\n',
      /NetSuite has no module/,
    ],
    ["noToSource", "define([], () => ({}).toSource());\n", /^toSource/],
  ] as const) {
    for (const [how, config] of [
      [
        "a config",
        { extends: ["biome-plugin-suitescript/configs/recommended"] },
      ],
      [
        "a rule listed by name",
        { linter: { rules: { preset: "none" } }, plugins: rule(name) },
      ],
    ] as const) {
      test(`an ignore comment can name ${name}, with ${how}`, async () => {
        const named = "lint/plugin/biome-plugin-suitescript";
        const ours = `${named}/${name}: reason`;
        const other = `${named}/requireEntryPoint: reason`;
        const found = await lintProject(JSON.stringify(config), {
          "all-other.js": `// biome-ignore-all ${other}\n${define}`,
          "all-ours.js": `// biome-ignore-all ${ours}\n${define}`,
          "bare.js": `// biome-ignore lint/plugin: reason\n${define}`,
          "none.js": define,
          "other.js": `// biome-ignore ${other}\n${define}`,
          "ours.js": `// biome-ignore ${ours}\n${define}`,
          "range.js": `// biome-ignore-start ${ours}\n${define}// biome-ignore-end ${ours}\n${define}`,
          "short.js": `// biome-ignore lint/plugin/${name}: reason\n${define}`,
        });
        assert.deepEqual(
          found
            .filter((d) => message.test(d.message))
            .map((d) => `${d.file}:${d.line}`),
          [
            "all-other.js:2",
            "none.js:1",
            "other.js:2",
            "range.js:4",
            "short.js:2",
          ],
        );
      });
    }
  }
});
