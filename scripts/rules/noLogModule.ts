import { acdvs, btonasse, help, type RuleData } from "../sources.ts";

export default {
  description:
    "Opt-in style: use the global `log`, not `N/log` (the opposite of `requireLogModule`)",
  example: "bad.js",
  preset: {
    optIn: "the opposite style to `requireLogModule`; enable only one",
  },
  sources: [
    help("log object", "section_4387812838"),
    acdvs("no-log-module"),
    btonasse("no-log-module"),
  ],
  tierZero: [
    "0005-guessing-rules-are-in-no-preset",
    "0006-suitescript-globals-have-two-opposite-loading-styles",
  ],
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
