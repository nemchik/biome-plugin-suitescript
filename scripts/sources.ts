// The types and helpers a rule's data uses to name its sources, whether it is in the rule's own
// file (src/rules/<name>.ts) or in a data file (scripts/rules/<name>.ts).
// `scripts/rule-registry.ts` collects the data; `scripts/rule-sources.ts` exports the result.
// Shared helpers belong here: every file in scripts/rules/ is read as one rule's data.

/** 1 Oracle agent skills, 2 type definitions, 3 Oracle documentation, 4 SuiteScript-specific rules, 5 generic JavaScript rules. */
export type Tier = 1 | 2 | 3 | 4 | 5;

export interface Source {
  tier: Tier;
  /** Link text, for example `Oracle help: N/https` or `` btonasse `no-amd-name` ``. */
  label: string;
  url: string;
  /** Set for an ESLint rule a rule here was ported from or overlaps; `scripts/migration-table.ts` reads it. */
  eslint?: { plugin: EslintPlugin; rule: string };
  /** Shown after the link on the rule's page: how the source differs from the rule here. */
  note?: string;
}

export type EslintPlugin =
  | "eslint-plugin-suitescript (acdvs)"
  | "eslint-plugin-suitescript (btonasse)"
  | "eslint-plugin-amd"
  | "eslint-plugin-suitescript-compat (hannasdev, overlap)";

/** A rule's description, details and sources, and why it is in no preset (set only for opt-in rules). */
export type RuleInfo = Pick<RuleData, "description" | "details" | "sources"> & {
  optIn?: string;
};

/** The presets, smallest first. Each holds every rule of the ones before it. */
export const PRESET_NAMES = ["minimal", "recommended", "strict"] as const;
export type Preset = (typeof PRESET_NAMES)[number];

/** The most characters a description may have: it is a row in docs/rules/README.md. */
export const DESCRIPTION_LIMIT = 150;

/** A rule's data: the default export of its own file or of its data file. */
export interface RuleData {
  /** One line for the rules index, DESCRIPTION_LIMIT characters at most, with no full stop at the end. */
  description: string;
  /** What the description leaves out, as markdown for the rule's page only. */
  details?: string;
  sources: Source[];
  /** The smallest preset the rule is in (docs/rule-priority.md, "Severity and presets"), or why it is in none. */
  preset: Preset | { optIn: string };
  /** Fixtures in test/fixtures and how many diagnostics the rule reports in each. */
  cases?: [fixture: string, expected: number][];
  /** The fixture `npm run docs` shows, when it is not the first case that reports the rule. */
  example?: string;
  /** Tier 0 decisions that shape the rule: ADR slugs in docs/adr. */
  tierZero?: string[];
  /** Results pages in docs/verification/results that the rule's behavior claims rest on. */
  verifications?: string[];
  /** Results pages that ran but did not confirm the rule's claim (linked from the rule page only). */
  unconfirmed?: string[];
  /**
   * The rule this one was split from (docs/rule-priority.md, "Splitting a rule"). The
   * pair shares one module whose findings carry an `unrunnable` verdict
   * (src/lib/split.ts); test/split-pairs.test.ts checks each rule reports its side.
   */
  splitFrom?: string;
}

const ACDVS =
  "https://github.com/acdvs/eslint-plugin-suitescript/blob/master/lib/rules/";
const BTONASSE =
  "https://github.com/btonasse/eslint-plugin-suitescript/blob/master/lib/rules/";
const AMD = "https://github.com/acdvs/eslint-plugin-amd/blob/main/lib/rules/";
/** hannasdev/eslint-plugin-suitescript-compat at the commit compared against (v0.2.6), so every link is a permalink. */
const COMPAT =
  "https://github.com/hannasdev/eslint-plugin-suitescript-compat/blob/919917617728f9bb185daaef93915139ae902beb/packages/eslint-plugin-suitescript-compat/src/rules/";
const SKILLS =
  "https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/";
const HELP = "https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/";
/** The type definitions repository at the commit #224 compared against (its master then), so every link is a permalink. */
const TYPINGS_REPO =
  "https://github.com/headintheclouddev/typings-suitescript-2.1";
export const TYPINGS_SHA = "47f906986ddf44e251ca91c10fdddeb88bb54a57";
export const TYPINGS_COMMIT = `${TYPINGS_REPO}/blob/${TYPINGS_SHA}/`;
const TYPINGS = `${TYPINGS_COMMIT}N/`;
export const BIOME = "https://biomejs.dev/linter/rules/";
/** Where the generated page for each rule lives. */
export const RULE_PAGES =
  "https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/rules/";
export const ADR =
  "https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/adr/";
/** The results pages in docs/verification/results: runtime evidence a rule's behavior claims rest on. */
export const VERIFICATION =
  "https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/";
/** A rule's own opinion, with nothing stronger behind it: Tier 4 in docs/rule-priority.md. */
export const opinion = (label: string): Source => ({
  label,
  tier: 4,
  url: "https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/rule-priority.md#source-tiers",
});

export const acdvs = (name: string): Source => ({
  eslint: { plugin: "eslint-plugin-suitescript (acdvs)", rule: name },
  label: `acdvs \`${name}\``,
  tier: 4,
  url: `${ACDVS}${name}.ts`,
});
export const btonasse = (name: string): Source => ({
  eslint: { plugin: "eslint-plugin-suitescript (btonasse)", rule: name },
  label: `btonasse \`${name}\``,
  tier: 4,
  url: `${BTONASSE}${name}.js`,
});
export const amd = (name: string): Source => ({
  eslint: { plugin: "eslint-plugin-amd", rule: name },
  label: `amd \`${name}\``,
  tier: 4,
  url: `${AMD}${name}.ts`,
});
/**
 * A rule of hannasdev's eslint-plugin-suitescript-compat that overlaps the rule here. The rules
 * here were written independently, not ported from it: it is credited, not the origin.
 */
export const suitescriptCompat = (name: string, note?: string): Source => ({
  eslint: {
    plugin: "eslint-plugin-suitescript-compat (hannasdev, overlap)",
    rule: name,
  },
  label: `hannasdev \`${name}\` (overlap)`,
  tier: 4,
  url: `${COMPAT}${name}.js`,
  ...(note === undefined ? {} : { note }),
});
export const help = (label: string, page: string): Source => ({
  label: `Oracle help: ${label}`,
  tier: 3,
  url: `${HELP}${page}.html`,
});
export const typings = (module: string): Source => ({
  label: `headintheclouddev \`N/${module}\``,
  tier: 2,
  url: `${TYPINGS}${module}.d.ts`,
});
export const skill = (
  label: string,
  name: string,
  path = "SKILL.md",
): Source => ({
  label,
  tier: 1,
  url: `${SKILLS}${name}/${path}`,
});
/** The type definitions repository's verifications, at the commit they were compared at (#224). */
export const TYPINGS_RESULTS = `${TYPINGS_COMMIT}verification/results/`;
/** A results page in the type definitions repository: runtime evidence behind a typing. */
export const typingsResult = (page: string): Source => ({
  label: `headintheclouddev verification \`${page}\``,
  tier: 2,
  url: `${TYPINGS_RESULTS}${page}.md`,
});
/** The whole N/ directory, for rules generated from every module's declarations. */
export const typingsDirectory = (): Source => ({
  label: "headintheclouddev `N/*`",
  tier: 2,
  url: `${TYPINGS_REPO}/tree/${TYPINGS_SHA}/N`,
});
export const owasp = (label = "OWASP skill", path = "SKILL.md") =>
  skill(label, "netsuite-owasp-secure-coding", path);
export const safe = (label = "SAFE guide", path = "SKILL.md") =>
  skill(label, "netsuite-sdf-safe-guide", path);
export const upgrade = (label = "upgrade skill", path = "SKILL.md") =>
  skill(label, "netsuite-suitescript-upgrade", path);
export const learning = () =>
  skill("learning skill", "netsuite-suitescript-learning");
export const aiConnector = (label = "AI connector skill", path = "SKILL.md") =>
  skill(label, "netsuite-ai-connector-instructions", path);
