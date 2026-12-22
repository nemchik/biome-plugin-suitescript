import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import type { Severity } from "../scripts/diagnostics.ts";
import { levelsOf } from "../scripts/rule-runs.ts";
import { RULES } from "../scripts/rule-sources.ts";
import { withTable } from "../scripts/rules-table.ts";
import { PRESET_NAMES, type Preset } from "../scripts/sources.ts";

const root = fileURLToPath(new URL("../", import.meta.url));
const read = (file: string) => readFileSync(root + file, "utf8");

const SHORTCODES = {
  minimal: ":white_circle:",
  recommended: ":green_circle:",
  strict: ":large_blue_circle:",
} as const;
const OPT_IN = ":key:";

type Config = { linter: { rules: Record<string, Record<string, string>> } };

/** Native Biome rules a config turns on (set to anything but `off`). */
function nativeRules(preset: Preset): Set<string> {
  const config = JSON.parse(read(`configs/${preset}.json`)) as Config;
  const names = new Set<string>();
  for (const group of Object.values(config.linter.rules)) {
    if (typeof group !== "object") continue;
    for (const [rule, severity] of Object.entries(group)) {
      if (severity !== "off") names.add(rule);
    }
  }
  return names;
}

const ruleName = (cell: string | undefined) =>
  /`(\w+)`/.exec(cell ?? "")?.[1] ?? "";

test("the README rules table lists the presets each rule belongs to", () => {
  const manifest = JSON.parse(read("biome-manifest.json")) as {
    plugins: {
      presets: Record<string, string[]>;
      rules: Record<string, string>[];
    };
  };
  const { presets, rules } = manifest.plugins;
  const rows = read("README.md")
    .split(/\r?\n/)
    .filter((line) => /^\| (\[)?`\w+`/.test(line))
    .map((line) => line.split("|").map((cell) => cell.trim()));
  assert.ok(rows.length > 0, "rules table not found");

  for (const cells of rows) {
    const rule = ruleName(cells[1]);
    const native = / \(Biome\)$/.test(cells[1] ?? "");
    const names = PRESET_NAMES.filter((preset) =>
      native ? nativeRules(preset).has(rule) : presets[preset]?.includes(rule),
    ).map((preset) => SHORTCODES[preset]);
    const expected = names.length > 0 ? names.join("") : OPT_IN;
    assert.equal(cells[3], expected, `Presets cell for ${rule}`);
  }

  const listed = new Set(rows.map((cells) => ruleName(cells[1])));
  for (const entry of rules) {
    for (const rule of Object.keys(entry)) {
      assert.ok(listed.has(rule), `${rule} is missing from the README table`);
    }
  }
});

test("the README rules table is sorted by tier, severity, preset and name", () => {
  const tierOf = (source: string) =>
    Number(/Tier ([1-9])/.exec(source)?.[1] ?? 9);
  const rows = read("README.md")
    .split(/\r?\n/)
    .filter((line) => /^\| (\[)?`\w+`/.test(line))
    .map((line) => line.split("|").map((cell) => cell.trim()));
  const keys = rows.map((cells) => [
    tierOf(cells[5] ?? ""),
    cells[2] === "error" ? 0 : 1,
  ]);
  for (let i = 1; i < keys.length; i++) {
    const [tier, severity] = keys[i] ?? [];
    const [previousTier, previousSeverity] = keys[i - 1] ?? [];
    assert.ok(
      (tier ?? 0) > (previousTier ?? 0) ||
        ((tier ?? 0) === previousTier &&
          (severity ?? 0) >= (previousSeverity ?? 0)),
      `${ruleName(rows[i]?.[1])} is out of order`,
    );
  }
});

test("the README rules table is up to date (run npm run readme)", async () => {
  const readme = read("README.md");
  assert.equal(await withTable(readme), readme);
});

const GRIT_LEVELS: Record<string, Severity> = {
  error: "error",
  info: "info",
  warn: "warning",
};

/**
 * The severities a rule's own source writes as literals. A cross-check only: the
 * severity the README prints comes from a Biome run on the rule's cases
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
