import { learning, type RuleData, upgrade } from "../sources.ts";

export default {
  description:
    "A module used (`record.load()`) must be loaded in `define`/`import` (`log` and `util` are globals)",
  example: "skills-bad.js",
  preset: "recommended",
  sources: [upgrade(), learning()],
  tierZero: ["0006-suitescript-globals-have-two-opposite-loading-styles"],
} satisfies RuleData;
