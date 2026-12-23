import { acdvs, btonasse, help, type RuleData } from "../sources.ts";

export default {
  cases: [
    ["bad.js", 1],
    ["requireLogTitle.js", 12],
    ["requireLogTitle.ts", 1],
    ["requireLogTitle-import-type.ts", 1],
  ],
  description:
    "`log.debug`, `audit`, `error` and `emergency` need a title that is not empty, `null` or `undefined`",
  details:
    "What NetSuite stores for a missing or blank title is verified in a Suitelet and, for `log.audit`, in a RESTlet. That other script types do the same is unverified.",
  example: "bad.js",
  preset: "recommended",
  sources: [
    help("log.debug", "section_4430385329"),
    acdvs("log-args"),
    btonasse("log-args"),
  ],
  tierZero: ["0002-options-are-separate-rules"],
  verifications: ["log-title-length", "log-blank-title"],
} satisfies RuleData;
