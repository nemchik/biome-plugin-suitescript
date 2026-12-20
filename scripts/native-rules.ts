// Native Biome rules the configs turn on because an Oracle source asks for what
// they check (see docs/rule-priority.md). Biome's own recommended rules are enabled
// in the `recommended` and `all` configs too (`configs/minimal` turns them off, ADR
// 0016), but only these are listed in the README.
export const NATIVE_RULES = [
  {
    group: "security",
    name: "noGlobalEval",
    presets: ["recommended", "all"],
    severity: "error",
  },
  {
    group: "nursery",
    name: "noImpliedEval",
    presets: ["recommended", "all"],
    severity: "error",
  },
  // Oracle's "Strict Mode" page (D-04): an undeclared assignment throws in 2.1 strict
  // code. Verified: docs/verification/results/strict-mode.md (C-030; 2.1 is strict only
  // with 'use strict'), with the legacy false-positive check recorded there.
  {
    group: "correctness",
    name: "noUndeclaredVariables",
    presets: ["recommended", "all"],
    severity: "error",
  },
  {
    group: "suspicious",
    name: "noAlert",
    presets: ["recommended", "all"],
    severity: "warn",
  },
  { group: "suspicious", name: "noVar", presets: ["all"], severity: "warn" },
  { group: "style", name: "useConst", presets: ["all"], severity: "warn" },
  { group: "style", name: "useTemplate", presets: ["all"], severity: "warn" },
  { group: "nursery", name: "useIncludes", presets: ["all"], severity: "warn" },
  { group: "style", name: "useForOf", presets: ["all"], severity: "warn" },
] as const;
