import assert from "node:assert/strict";
import type { Diagnostic, Severity } from "../scripts/diagnostics.ts";

export { type Diagnostic, lint } from "../scripts/diagnostics.ts";

export const ALL = ["biome-plugin-suitescript/presets/all"];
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
