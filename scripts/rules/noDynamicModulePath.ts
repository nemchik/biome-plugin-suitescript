import { amd, owasp, type RuleData } from "../sources.ts";

export default {
  cases: [["dynamic-require.js", 2]],
  description: "`require()` takes string literal module names, not expressions",
  preset: "recommended",
  sources: [
    owasp("OWASP skill: quick reference", "quick-reference.md"),
    amd("no-dynamic-require"),
  ],
} satisfies RuleData;
