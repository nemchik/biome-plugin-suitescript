import { help, type RuleData } from "../sources.ts";

export default {
  cases: [
    ["r-util-module.js", 1],
    ["r-util.js", 0],
  ],
  description:
    "Opt-in style: use the global `util`, not `N/util` (the opposite of `requireUtilModule`)",
  preset: {
    optIn: "the opposite style to `requireUtilModule`; enable only one",
  },
  sources: [help("util Object", "section_4387813290")],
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
