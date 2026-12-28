// The data behind the manifest's presets, the rule pages, their index and the rule
// tests. Each rule's data is at the end of its own file, src/rules/<name>.ts, or still in a data
// file, scripts/rules/<name>.ts (`npm run new-rule` creates one), so parallel rule branches touch no
// shared file (#251); this module collects them. The build cuts it from the compiled rule
// (scripts/rule-file.ts).
import { fileURLToPath } from "node:url";
import { collect } from "./rule-registry.ts";

export {
  ADR,
  BIOME,
  type EslintPlugin,
  RULE_PAGES,
  type RuleInfo,
  type Source,
  type Tier,
  VERIFICATION,
} from "./sources.ts";

const registry = await collect({
  dataDir: fileURLToPath(new URL("rules/", import.meta.url)),
  rulesDir: fileURLToPath(new URL("../src/rules/", import.meta.url)),
});

/** Every rule's description, details, sources and opt-in reason, by rule name. */
export const RULES = registry.RULES;
/** Each preset's rules; a rule's data names the smallest preset it is in. */
export const PRESETS = registry.PRESETS;
/** [rule, fixture, expected diagnostics], read by the tests. */
export const CASES = registry.CASES;
/** The fixture `npm run docs` shows for each rule. */
export const EXAMPLES = registry.EXAMPLES;
/** [original, split]: each rule split for `minimal` and the rule it was split from. */
export const SPLITS = registry.SPLITS;
/** Rules shaped by a Tier 0 decision (an ADR in docs/adr), by rule name. */
export const TIER_ZERO = registry.TIER_ZERO;
/** Rules whose behavior claims rest on a verification (a page in docs/verification/results), by rule name. */
export const VERIFICATIONS = registry.VERIFICATIONS;
/**
 * Verifications that ran but did not confirm a rule's claim, by rule name. The rule page links
 * them, but not as "Verified", since the claim still rests on its source.
 */
export const UNCONFIRMED = registry.UNCONFIRMED;

/** Descriptions and Biome documentation slugs for the native rules in `NATIVE_RULES`. */
export const NATIVE_INFO: Record<
  string,
  { description: string; slug: string }
> = {
  noAlert: {
    description:
      'No `alert`, `confirm` or `prompt`; use `N/ui/dialog` or `N/ui/message` (SAFE guide: `dialog.alert()`, "NOT alert()")',
    slug: "no-alert",
  },
  noEmptyBlockStatements: {
    description:
      'No empty block, such as a `catch` that hides an error; a comment inside says it is on purpose (OWASP skill\'s checklist: "no empty catch blocks")',
    slug: "no-empty-block-statements",
  },
  noGlobalEval: {
    description: 'No `eval()` (Oracle\'s OWASP skill: "Never use `eval`")',
    slug: "no-global-eval",
  },
  noSecrets: {
    description:
      "No hard-coded credential: a format Biome knows (AWS key, Slack token, JWT, password in a URL) or a string that looks random",
    slug: "no-secrets",
  },
  noShadow: {
    description:
      "No variable with the name of one in an outer scope, such as a `record` that hides the loaded module",
    slug: "no-shadow",
  },
  noUndeclaredVariables: {
    description:
      "No undeclared variable: reading one throws `ReferenceError`, and so does assigning to one under `'use strict'` in 2.1",
    slug: "no-undeclared-variables",
  },
  noUnusedFunctionParameters: {
    description:
      "No unused parameter, such as a dependency the module never uses; start its name with `_` to keep one on purpose",
    slug: "no-unused-function-parameters",
  },
  noVar: {
    description:
      'Use `const`/`let`, not `var` (upgrade skill: "Modernize JavaScript")',
    slug: "no-var",
  },
  useConst: {
    description: "Use `const` for never-reassigned bindings (upgrade skill)",
    slug: "use-const",
  },
  useForOf: {
    description:
      "Use `for...of` where the index is only used to read (upgrade skill)",
    slug: "use-for-of",
  },
  useTemplate: {
    description:
      "Use template literals, not string concatenation (upgrade skill)",
    slug: "use-template",
  },
};
