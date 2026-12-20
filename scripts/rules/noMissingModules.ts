import { learning, type RuleData, upgrade } from "../sources.ts";

export default {
  description:
    "A module used (`record.load()`) must be loaded in `define`/`import` (`log` and `util` are globals)",
  example: "skills-bad.js",
  preset: "recommended",
  sources: [upgrade(), learning()],
  tierZero: ["0006-suitescript-globals-have-two-opposite-loading-styles"],
  verifications: [
    "globals-log-util",
    "globals-log-util-suitelet",
    "globals-log-util-mapreduce",
    "globals-log-util-scheduled",
    "globals-log-util-userevent",
    "globals-log-util-entry-points",
    "client-globals-and-record-id",
  ],
} satisfies RuleData;
