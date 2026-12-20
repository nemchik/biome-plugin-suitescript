import { learning, type RuleData, upgrade } from "../sources.ts";

export default {
  cases: [["r-log.js", 1]],
  description:
    "A used `log.*` needs `N/log` loaded (the upgrade skill recommends it; the global needs no loading)",
  preset: "all",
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
