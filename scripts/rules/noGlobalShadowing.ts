import { type RuleData, upgrade } from "../sources.ts";

export default {
  cases: [
    ["r-amd.js", 1],
    ["r-realworld.js", 0],
  ],
  description:
    "No variable named `log` or `util` other than the N/log, N/util module itself",
  preset: "recommended",
  sources: [upgrade()],
  verifications: ["globals-shadowing", "globals-shadowing-suitelet"],
} satisfies RuleData;
