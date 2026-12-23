import { amd, owasp, type RuleData } from "../sources.ts";

export default {
  cases: [
    ["dynamic-require.js", 1],
    ["noDynamicModulePath-dynamic.js", 17],
    ["noDynamicModulePath-fixed.js", 0],
    ["noDynamicModulePath-fixed.ts", 0],
    ["noDynamicModulePath-own.js", 0],
    ["noDynamicModulePath-provided.js", 4],
    ["noDynamicModulePath-provided.ts", 1],
    ["define-this-factory-require.ts", 1],
  ],
  description:
    "`require()` takes module names fixed in the source (a string, or a `const` that holds one), not expressions",
  preset: "recommended",
  sources: [
    owasp("OWASP skill: quick reference", "quick-reference.md"),
    amd("no-dynamic-require"),
  ],
} satisfies RuleData;
