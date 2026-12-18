import { opinion, type RuleData } from "../sources.ts";

export default {
  cases: [
    ["r-util-prefer.js", 4],
    ["r-util-library.js", 0],
  ],
  description:
    "Use `util.each` instead of `forEach` on an array literal or `Object.keys/values/entries(o)` (a bare `x.forEach` is skipped: `util.each` does nothing for a `Set` or `Map`)",
  preset: "all",
  sources: [opinion("house preference")],
  verifications: ["util-each"],
} satisfies RuleData;
