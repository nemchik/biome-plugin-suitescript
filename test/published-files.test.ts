// What a consumer downloads: a rule's data (its description, sources and cases) is for the docs
// and the tests, so none of it may be in the package, whichever of the two forms the rule has.
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { parseSync } from "oxc-parser";
import { requireBuild } from "../scripts/built.ts";
import { CASES, RULES } from "../scripts/rule-sources.ts";

const root = fileURLToPath(new URL("../", import.meta.url));
const read = (path: string) => readFileSync(join(root, path), "utf8");

requireBuild();
const { files } = JSON.parse(read("package.json")) as { files: string[] };
/** Every published file but the README, which describes some rules itself. */
const published = files
  .filter((entry) => !["LICENSE", "README.md"].includes(entry))
  .flatMap((entry) =>
    entry.endsWith(".json")
      ? [entry]
      : readdirSync(join(root, entry), { recursive: true })
          .map((file) => `${entry}/${String(file).replaceAll("\\", "/")}`)
          .filter((file) => /\.\w+$/.test(file)),
  );

/** The rules whose own file holds their data: they have no file in scripts/rules/. */
const whole = Object.keys(RULES).filter(
  (name) => !existsSync(join(root, `scripts/rules/${name}.ts`)),
);

test("no published file holds a rule's description, details, opt-in reason or cases", () => {
  const texts = Object.values(RULES)
    .flatMap(({ description, details, optIn }) => [description, details, optIn])
    .filter((text) => text !== undefined)
    // As the source may write it, and as a compiler writes one with a quote or a line break in it.
    .flatMap((text) => [text, JSON.stringify(text).slice(1, -1)]);
  // In quotes: the manifest names a rule's file, and a fixture may have the same name.
  const fixtures = CASES.map(([, fixture]) => `"${fixture}"`);
  const data = [...new Set([...texts, ...fixtures])];
  assert.ok(published.length > Object.keys(RULES).length);
  const found = published.flatMap((path) => {
    const content = read(path);
    return data
      .filter((text) => content.includes(text))
      .map((text) => `${path}: ${text}`);
  });
  assert.deepEqual(found, []);
});

test("a rule loaded by name exports its check alone, and reads only Biome's runtime and src/lib", () => {
  assert.ok(whole.length > 0);
  for (const name of Object.keys(RULES)) {
    const file = `dist/rules/${name}.js`;
    const { staticExports, staticImports } = parseSync(file, read(file)).module;
    assert.deepEqual(
      staticExports.flatMap(({ entries }) =>
        entries.map(({ exportName }) => exportName.name ?? exportName.kind),
      ),
      [name],
    );
    for (const { moduleRequest } of staticImports) {
      assert.match(
        moduleRequest.value,
        /^(@biomejs\/runtime\/plugin|\.\.\/lib\/[\w-]+\.js)$/,
        file,
      );
    }
  }
});
