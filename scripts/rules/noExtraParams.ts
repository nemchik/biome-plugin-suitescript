import { amd, btonasse, type RuleData } from "../sources.ts";

export default {
  cases: [
    ["define-shapes.js", 1],
    ["define-rest-parameter.js", 1],
  ],
  description:
    "More callback parameters than dependencies (the extra parameters are always `undefined`)",
  preset: "recommended",
  sources: [btonasse("no-extra-modules"), amd("no-extra-params")],
} satisfies RuleData;
