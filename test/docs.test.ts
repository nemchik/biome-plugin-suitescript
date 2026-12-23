import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import type { Severity } from "../scripts/diagnostics.ts";
import { NATIVE_RULES } from "../scripts/native-rules.ts";
import { pages } from "../scripts/rule-docs.ts";
import { levelsOf } from "../scripts/rule-runs.ts";
import {
  NATIVE_INFO,
  RULES,
  UNCONFIRMED,
  VERIFICATIONS,
} from "../scripts/rule-sources.ts";
import { DESCRIPTION_LIMIT, PRESET_NAMES } from "../scripts/sources.ts";

const root = fileURLToPath(new URL("../", import.meta.url));
const dir = fileURLToPath(new URL("../docs/rules/", import.meta.url));
// Rendering the pages lints every rule fixture, so do it once and share it.
const all = await pages();

test("every plugin rule has a generated page, the index is there, and no page is left over (run npm run docs)", () => {
  assert.deepEqual(readdirSync(dir).sort(), Object.keys(all).sort());
});

test("the rule pages and their index are up to date (run npm run docs)", () => {
  for (const [file, content] of Object.entries(all)) {
    assert.equal(
      readFileSync(dir + file, "utf8").replace(/\r\n/g, "\n"),
      content,
      `${file} is stale`,
    );
  }
});

test("each rule page says it is generated", () => {
  for (const file of readdirSync(dir)) {
    assert.match(
      readFileSync(dir + file, "utf8"),
      /^<!--\s+This page is generated\. Do not edit it by hand/,
      file,
    );
  }
});

test("a rule page offers a preset only when the rule is in one", () => {
  for (const [name, info] of Object.entries(RULES)) {
    const text = all[`${name}.md`] ?? "";
    assert.ok(
      text.includes(
        `Enable it with \`"plugins": ["biome-plugin-suitescript/${name}"]\``,
      ),
      `${name}'s page does not say how to enable it`,
    );
    assert.equal(
      text.includes("or through a preset"),
      info.optIn === undefined,
      `${name}'s page is wrong about presets`,
    );
  }
});

test("a verification that did not confirm a rule is linked from its page, not marked verified", () => {
  for (const [name, slugs] of Object.entries(UNCONFIRMED)) {
    for (const slug of slugs) {
      assert.ok(
        existsSync(
          new URL(`../docs/verification/results/${slug}.md`, import.meta.url),
        ),
        `${slug} has no results page`,
      );
      assert.ok(
        !VERIFICATIONS[name]?.includes(slug),
        `${name} lists ${slug} as both verified and not confirmed`,
      );
      assert.match(
        all[`${name}.md`] ?? "",
        new RegExp(`- Tested, not confirmed: \\[${slug}\\]`),
        `${name}'s page does not link ${slug}`,
      );
      assert.ok(
        !all[`${name}.md`]?.includes(`- Verified: [${slug}]`),
        `${name}'s page marks ${slug} as verified`,
      );
    }
  }
});

/** The index's rows as cells: this plugin's rules link to their page, Biome's to its site. */
const rows = (all["README.md"] ?? "")
  .split("\n")
  .filter((line) => line.startsWith("| [`"))
  .map((line) => line.slice(2, -2).split(" | "));
const ruleName = (cells: string[]) => /`(\w+)`/.exec(cells[0] ?? "")?.[1] ?? "";
const isNative = (cells: string[]) =>
  cells[0]?.includes("(https://biomejs.dev/");

test("the index lists every plugin rule and every native rule the configs choose, once", () => {
  assert.deepEqual(rows.map(ruleName), [
    ...Object.keys(RULES).sort(),
    ...NATIVE_RULES.map((rule) => rule.name).sort(),
  ]);
});

type Config = { linter: { rules: Record<string, Record<string, string>> } };

test("the index names the smallest preset each rule is in", () => {
  const read = (file: string) => JSON.parse(readFileSync(root + file, "utf8"));
  const manifest = read("biome-manifest.json") as {
    plugins: { presets: Record<string, string[]> };
  };
  const nativeIn = (preset: string, rule: string) =>
    Object.values((read(`configs/${preset}.json`) as Config).linter.rules).some(
      (group) => typeof group === "object" && rule in group,
    );
  for (const cells of rows) {
    const rule = ruleName(cells);
    const smallest = PRESET_NAMES.find((preset) =>
      isNative(cells)
        ? nativeIn(preset, rule)
        : manifest.plugins.presets[preset]?.includes(rule),
    );
    assert.equal(cells[2], smallest ?? "opt-in", `Preset cell for ${rule}`);
  }
});

test(`every description in the index has ${DESCRIPTION_LIMIT} characters at most (put the rest in the data file's details)`, () => {
  assert.deepEqual(
    Object.entries({ ...RULES, ...NATIVE_INFO })
      .filter(([, info]) => info.description.length > DESCRIPTION_LIMIT)
      .map(([name, info]) => `${name}: ${info.description.length}`),
    [],
  );
});

test("the index has no padding", () => {
  for (const line of (all["README.md"] ?? "").split("\n")) {
    assert.doesNotMatch(line, /^\|.*(?: {2}|-{4})/);
  }
});

const GRIT_LEVELS: Record<string, Severity> = {
  error: "error",
  info: "info",
  warn: "warning",
};

/**
 * The severities a rule's own source writes as literals. A cross-check only: the
 * severity the pages print comes from a Biome run on the rule's cases
 * (scripts/rule-runs.ts), which misses a path no case reaches. A severity passed as
 * a variable or from src/lib is not seen here, only there.
 */
function literalLevels(name: string): Severity[] {
  const dir = `${root}src/rules/`;
  const file = readdirSync(dir).find((f) => f.split(".")[0] === name);
  assert.ok(file, `no rule file for ${name}`);
  const text = readFileSync(dir + file, "utf8");
  const found = file.endsWith(".grit")
    ? [...text.matchAll(/severity="(\w+)"/g)].map(
        (m) => GRIT_LEVELS[m[1] ?? ""] ?? (m[1] as Severity),
      )
    : [...text.matchAll(/registerDiagnostic\(\s*[^,]+,\s*"(\w+)"/g)].map(
        (m) => m[1] as Severity,
      );
  return [...new Set(found)];
}

for (const name of Object.keys(RULES)) {
  test(`${name}'s cases reach every severity its source writes`, async () => {
    const reached = await levelsOf(name);
    for (const level of literalLevels(name)) {
      assert.ok(
        reached.includes(level),
        `${name} writes "${level}" but none of its cases reports at that level (reached: ${reached.join(", ")}): add a case that reaches this path to scripts/rules/${name}.ts`,
      );
    }
  });
}
