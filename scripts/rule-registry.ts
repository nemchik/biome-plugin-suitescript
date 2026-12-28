// Collects every rule's data into the maps the build, the docs and the tests read. The data is in
// the rule's own file (scripts/rule-file.ts) or, for a rule not yet in that form, in its data file,
// scripts/rules/<name>.ts. A rule branch edits no shared file (#251).
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { dataUrl, holdsData } from "./rule-file.ts";
import {
  PRESET_NAMES,
  type Preset,
  type RuleData,
  type RuleInfo,
} from "./sources.ts";

export interface Registry {
  RULES: Record<string, RuleInfo>;
  /** Each preset's rules, alphabetical. */
  PRESETS: Record<Preset, string[]>;
  /** [rule, fixture, expected diagnostics] */
  CASES: [string, string, number][];
  /** [original, split]: each rule split for `minimal` and the rule it was split from. */
  SPLITS: [string, string][];
  /** The fixture `npm run docs` shows for each rule: its `example`, else its first case that reports it. */
  EXAMPLES: Record<string, string>;
  TIER_ZERO: Record<string, string[]>;
  VERIFICATIONS: Record<string, string[]>;
  UNCONFIRMED: Record<string, string[]>;
}

export interface Folders {
  /** src/rules: one `<name>.ts` file per rule. */
  rulesDir: string;
  /** scripts/rules: a `<name>.ts` data file for each rule whose own file does not hold its data. */
  dataDir: string;
}

/** The names of the `.ts` files in a folder, sorted. */
const names = (dir: string) =>
  readdirSync(dir)
    .map((file) => file.split("."))
    .filter(([name, ext]) => name && ext === "ts")
    .map(([name]) => name as string)
    .sort();

export async function collect({
  rulesDir,
  dataDir,
}: Folders): Promise<Registry> {
  const rules = names(rulesDir);
  const data = names(dataDir);
  const inOneFile = new Set(
    rules.filter((name) => holdsData(join(rulesDir, `${name}.ts`))),
  );
  for (const name of rules) {
    if (inOneFile.has(name) && data.includes(name)) {
      throw new Error(
        `${name} has its data twice, in src/rules/${name}.ts and in scripts/rules/${name}.ts: remove scripts/rules/${name}.ts.`,
      );
    }
    if (!inOneFile.has(name) && !data.includes(name)) {
      throw new Error(
        `${name} has no data: end src/rules/${name}.ts with \`export default { ... } satisfies RuleData\`, or add scripts/rules/${name}.ts (npm run new-rule creates one).`,
      );
    }
  }
  for (const name of data) {
    if (!rules.includes(name)) {
      throw new Error(
        `${name} has a data file but no rule in src/rules: remove scripts/rules/${name}.ts or add the rule.`,
      );
    }
  }

  const registry: Registry = {
    CASES: [],
    EXAMPLES: {},
    PRESETS: { minimal: [], recommended: [], strict: [] },
    RULES: {},
    SPLITS: [],
    TIER_ZERO: {},
    UNCONFIRMED: {},
    VERIFICATIONS: {},
  };
  for (const name of rules) {
    const inRule = inOneFile.has(name);
    /** The file to correct when the data is wrong. */
    const where = `${inRule ? "src" : "scripts"}/rules/${name}.ts`;
    const url = inRule
      ? dataUrl(join(rulesDir, `${name}.ts`))
      : pathToFileURL(join(dataDir, `${name}.ts`)).href;
    const { default: rule } = (await import(url)) as { default?: RuleData };
    if (!rule) {
      throw new Error(
        `${name}'s data file has no default export: end scripts/rules/${name}.ts with \`export default { ... } satisfies RuleData\`.`,
      );
    }
    const info: RuleInfo = {
      description: rule.description,
      sources: rule.sources,
    };
    if (rule.details) info.details = rule.details;
    if (!rule.preset) {
      throw new Error(
        `${name} has no preset: give ${where} the smallest preset it is in, or { optIn: "<reason>" }.`,
      );
    }
    if (typeof rule.preset === "string") {
      const smallest = PRESET_NAMES.indexOf(rule.preset);
      if (smallest < 0) {
        throw new Error(
          `${name} has an unknown preset "${rule.preset}" in ${where}: use ${PRESET_NAMES.join(", ")} or { optIn: "<reason>" }.`,
        );
      }
      for (const preset of PRESET_NAMES.slice(smallest)) {
        registry.PRESETS[preset].push(name);
      }
    } else {
      if (!rule.preset.optIn?.trim()) {
        throw new Error(
          `${name} is opt-in without a reason: give ${where} a preset or an optIn reason.`,
        );
      }
      info.optIn = rule.preset.optIn;
    }
    registry.RULES[name] = info;
    for (const [fixture, expected] of rule.cases ?? []) {
      registry.CASES.push([name, fixture, expected]);
    }
    const example =
      rule.example ?? rule.cases?.find(([, expected]) => expected > 0)?.[0];
    if (example) registry.EXAMPLES[name] = example;
    if (rule.tierZero) registry.TIER_ZERO[name] = rule.tierZero;
    if (rule.verifications) registry.VERIFICATIONS[name] = rule.verifications;
    if (rule.unconfirmed) registry.UNCONFIRMED[name] = rule.unconfirmed;
    if (rule.splitFrom !== undefined) {
      if (!rules.includes(rule.splitFrom) || rule.splitFrom === name) {
        throw new Error(
          `${name} is split from "${rule.splitFrom}", which is not another rule in src/rules.`,
        );
      }
      registry.SPLITS.push([rule.splitFrom, name]);
    }
  }
  return registry;
}
