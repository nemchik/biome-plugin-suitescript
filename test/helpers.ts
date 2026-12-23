import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import type { Diagnostic, Severity } from "../scripts/diagnostics.ts";

export const STRICT = ["biome-plugin-suitescript/presets/strict"];
export const rule = (...names: string[]) =>
  names.map((name) => `biome-plugin-suitescript/${name}`);

/** The messages, in report order, of every diagnostic or of those at one severity. */
export const messages = (found: Diagnostic[], severity?: Severity) =>
  found
    .filter((d) => severity === undefined || d.severity === severity)
    .map((d) => d.message);

/** The diagnostics whose message matches `pattern`. */
export const matching = (found: Diagnostic[], pattern: RegExp) =>
  found.filter((d) =>
    new RegExp(pattern.source, pattern.flags).test(d.message),
  );

const listed = (found: Diagnostic[]) =>
  found
    .map((d) => `  ${d.severity} ${d.file}:${d.line} ${d.message}`)
    .join("\n") || "  (nothing)";

/** Asserts a diagnostic's message matches `pattern`, at `severity` when given. */
export function assertReports(
  found: Diagnostic[],
  pattern: RegExp,
  severity?: Severity,
): void {
  assert.ok(
    matching(found, pattern).some(
      (d) => severity === undefined || d.severity === severity,
    ),
    `expected ${severity ? `an ${severity}` : "a"} diagnostic matching ${pattern}, got:\n${listed(found)}`,
  );
}

/** Asserts no diagnostic's message matches `pattern`. */
export function assertNotReports(found: Diagnostic[], pattern: RegExp): void {
  assert.deepEqual(
    messages(matching(found, pattern)),
    [],
    `expected no diagnostic matching ${pattern}`,
  );
}

/** Asserts no diagnostic is at `severity`. */
export function assertNone(found: Diagnostic[], severity: Severity): void {
  assert.deepEqual(
    messages(found, severity),
    [],
    `expected no ${severity} diagnostic, got:\n${listed(found)}`,
  );
}

/** Asserts every diagnostic is at `severity` (no other level, info included, slips through). */
export function assertAll(found: Diagnostic[], severity: Severity): void {
  assert.deepEqual(
    found.filter((d) => d.severity !== severity).map((d) => d.message),
    [],
    `expected only ${severity} diagnostics, got:\n${listed(found)}`,
  );
}

/**
 * Each 1.x rule and preset that 2.0 does not have, with the names that take its place (none
 * for a check that is gone), from the table in docs/upgrading-to-2.0.md.
 */
export function movedIn2(): Map<string, string[]> {
  const text = readFileSync(
    new URL("../docs/upgrading-to-2.0.md", import.meta.url),
    "utf8",
  );
  const section = /^## Old and new names$([\s\S]*?)^## /m.exec(text)?.[1] ?? "";
  const names = (cell = "") =>
    [...cell.matchAll(/`([\w/]+)`/g)].map((match) => match[1] ?? "");
  const rows = section
    .split("\n")
    .filter((line) => line.startsWith("| `"))
    .map((line) => line.split(" | "));
  assert.ok(rows.length > 0, "docs/upgrading-to-2.0.md has no table");
  return new Map(rows.map(([old, now]) => [names(old)[0] ?? "", names(now)]));
}

/** Every lint rule in the installed Biome by group, nursery included, from its configuration schema. */
export function nativeRules(): Record<string, string[]> {
  const { $defs } = JSON.parse(
    readFileSync(
      new URL(
        "../node_modules/@biomejs/biome/configuration_schema.json",
        import.meta.url,
      ),
      "utf8",
    ),
  ) as { $defs: Record<string, { properties?: object } | undefined> };
  // Each rule group is a property of `Rules` (`nursery`) and a definition (`Nursery`).
  // `Rules` and the groups also hold settings, which are not rules.
  const settings = ["preset", "recommended"];
  const keys = (definition: string) =>
    Object.keys($defs[definition]?.properties ?? {}).filter(
      (key) => !settings.includes(key),
    );
  return Object.fromEntries(
    keys("Rules").map((group) => {
      const rules = keys(group.charAt(0).toUpperCase() + group.slice(1));
      assert.ok(rules.length > 0, `Biome's schema lists no rule in ${group}`);
      return [group, rules];
    }),
  );
}
