import { opinion, type RuleData } from "../sources.ts";

export default {
  cases: [
    ["r-util-prefer.js", 2],
    ["r-util-library.js", 0],
  ],
  description:
    "Use `util.extend(receiver, contributor)` instead of two-argument `Object.assign` (the same behavior, verified)",
  preset: "all",
  sources: [opinion("house preference")],
  verifications: ["util-extend"],
} satisfies RuleData;
