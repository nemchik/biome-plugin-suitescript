// Native Biome rules the configs turn on because an Oracle source asks for what they
// check or because they replace a rule of ours (docs/rule-priority.md, "Native Biome
// rules"). Biome's own recommended rules are enabled in the `recommended` and `strict`
// configs too (`configs/minimal` turns them off, ADR 0016), but only these are listed in
// docs/rules/README.md. Never a nursery rule, and never "off" for a rule Biome recommends (ADR 0018,
// test/configs.test.ts).

/** A native rule, the presets whose config sets it, and its level and options there. */
export interface NativeRule {
  group: string;
  name: string;
  options?: Record<string, unknown>;
  presets: readonly ("recommended" | "strict")[];
  severity: "error" | "warn";
}

export const NATIVE_RULES: readonly NativeRule[] = [
  {
    group: "security",
    name: "noGlobalEval",
    presets: ["recommended", "strict"],
    severity: "error",
  },
  // At Biome's default threshold (41) this also reports NetSuite URLs, page paths and
  // long names. At 100 it reports only the token formats Biome knows (an AWS key id, a
  // Slack token, a JWT, a password in a URL), not a random string.
  {
    group: "security",
    name: "noSecrets",
    options: { entropyThreshold: 100 },
    presets: ["recommended", "strict"],
    severity: "error",
  },
  // Oracle's "Strict Mode" page (D-04): an undeclared assignment throws in 2.1 strict
  // code. Verified: docs/verification/results/strict-mode.md (C-030; 2.1 is strict only
  // with 'use strict'), with the legacy false-positive check recorded there.
  {
    group: "correctness",
    name: "noUndeclaredVariables",
    presets: ["recommended", "strict"],
    severity: "error",
  },
  {
    group: "suspicious",
    name: "noAlert",
    presets: ["recommended", "strict"],
    severity: "warn",
  },
  {
    group: "suspicious",
    name: "noShadow",
    presets: ["recommended", "strict"],
    severity: "warn",
  },
  {
    group: "suspicious",
    name: "noEmptyBlockStatements",
    presets: ["recommended", "strict"],
    severity: "warn",
  },
  // Biome recommends it already. Listed because the configs turned it off until 2.0.
  {
    group: "correctness",
    name: "noUnusedFunctionParameters",
    presets: ["recommended", "strict"],
    severity: "warn",
  },
  { group: "suspicious", name: "noVar", presets: ["strict"], severity: "warn" },
  { group: "style", name: "useConst", presets: ["strict"], severity: "warn" },
  {
    group: "style",
    name: "useTemplate",
    presets: ["strict"],
    severity: "warn",
  },
  { group: "style", name: "useForOf", presets: ["strict"], severity: "warn" },
];
