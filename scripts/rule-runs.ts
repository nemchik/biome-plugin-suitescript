// What each plugin rule reports when Biome runs it alone on its case fixtures: the
// rule pages' examples and every rule's severity (README table, rule pages, the
// minimal preset's test) come from here, one run per rule, kept for the process.
import { type Diagnostic, lint, type Severity } from "./diagnostics.ts";
import { CASES, EXAMPLES } from "./rule-sources.ts";

const runs = new Map<string, Diagnostic[]>();

/**
 * What a rule alone reports on its example fixture and on every fixture its cases
 * expect it to report on: one Biome run per rule, kept for the process.
 */
export function caseDiagnostics(name: string): Diagnostic[] {
  let found = runs.get(name);
  if (!found) {
    const fixtures = CASES.filter(([rule, , n]) => rule === name && n > 0).map(
      ([, fixture]) => fixture,
    );
    const example = EXAMPLES[name];
    if (example) fixtures.unshift(example);
    if (fixtures.length === 0) {
      throw new Error(
        `${name} has no case that reports it: give scripts/rules/${name}.ts one`,
      );
    }
    found = lint([`biome-plugin-suitescript/${name}`], fixtures);
    if (found.length === 0) {
      throw new Error(`${name} reports nothing on ${fixtures.join(", ")}`);
    }
    runs.set(name, found);
  }
  return found;
}

/**
 * Every severity a rule reports at on its case fixtures, read from Biome's report, so
 * a severity passed as a variable or from a shared helper counts too.
 */
export function levelsOf(name: string): Severity[] {
  return [...new Set(caseDiagnostics(name).map((d) => d.severity))].sort();
}

/**
 * The rule's severity as the README and the rule pages print it, in Biome's config
 * vocabulary (`warn`, not the reported `warning`): `error` if it reports any.
 */
export function severityOf(name: string): "error" | "warn" {
  return levelsOf(name).includes("error") ? "error" : "warn";
}
