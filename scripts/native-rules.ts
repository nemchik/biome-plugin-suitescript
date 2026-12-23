// Native Biome rules the configs turn on because an Oracle source asks for what they
// check or because they replace a rule of ours (docs/rule-priority.md, "Native Biome
// rules"). Biome's own recommended rules are enabled in the `recommended` and `strict`
// configs too (`configs/minimal` turns them off, ADR 0016), but only these are listed in
// docs/rules/README.md. Never a nursery rule, and never "off" for a rule Biome recommends (ADR 0018,
// test/configs.test.ts).

/**
 * A native rule, the presets whose config sets it, and its level there. `on` takes Biome's
 * own default severity.
 */
export interface NativeRule {
  group: string;
  name: string;
  presets: readonly ("recommended" | "strict")[];
  severity: "error" | "on" | "warn";
}

export const NATIVE_RULES: readonly NativeRule[] = [
  {
    group: "security",
    name: "noGlobalEval",
    presets: ["recommended", "strict"],
    severity: "error",
  },
  // On because Oracle says not to hard-code credentials. Its severity and threshold are the
  // consumer's preference, so both stay at Biome's defaults (info and 41 on 2.6.11).
  {
    group: "security",
    name: "noSecrets",
    presets: ["recommended", "strict"],
    severity: "on",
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
