// What each plugin rule reports when Biome runs it alone on its case fixtures: the
// rule pages' examples and every rule's severity (the rule pages, their index, the
// minimal preset's test) come from here, one run per rule, kept for the process. Ask for
// every rule at once (`Promise.all`): lint() bounds how many Biome processes run.
import { type Diagnostic, lint, type Severity } from "./diagnostics.ts";
import { CASES, EXAMPLES } from "./rule-sources.ts";

const runs = new Map<string, Promise<Diagnostic[]>>();

/**
 * What a rule alone reports on its example fixture and on every fixture its cases
 * expect it to report on: one Biome run per rule, kept for the process.
 */
export function caseDiagnostics(name: string): Promise<Diagnostic[]> {
  let found = runs.get(name);
  if (!found) {
    found = runCases(name);
    runs.set(name, found);
  }
  return found;
}

async function runCases(name: string): Promise<Diagnostic[]> {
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
  const found = await lint([`biome-plugin-suitescript/${name}`], fixtures);
  if (found.length === 0) {
    throw new Error(`${name} reports nothing on ${fixtures.join(", ")}`);
  }
  return found;
}

/**
 * Every severity a rule reports at on its case fixtures, read from Biome's report, so
 * a severity passed as a variable or from a shared helper counts too.
 */
export async function levelsOf(name: string): Promise<Severity[]> {
  const found = await caseDiagnostics(name);
  return [...new Set(found.map((d) => d.severity))].sort();
}

/**
 * The rule's severity as the rule pages and their index print it, in Biome's config
 * vocabulary (`warn`, not the reported `warning`): `error` if it reports any.
 */
export async function severityOf(name: string): Promise<"error" | "warn"> {
  return (await levelsOf(name)).includes("error") ? "error" : "warn";
}
