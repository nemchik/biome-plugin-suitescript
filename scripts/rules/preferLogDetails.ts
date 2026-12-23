import { acdvs, btonasse, type RuleData } from "../sources.ts";

export default {
  cases: [
    ["log-local-binding.js", 1],
    ["preferLogDetails-import-default.js", 1],
    ["matrix-mixed-import.ts", 1],
    ["matrix-split-calls.js", 1],
    ["matrix-this-parameter.ts", 1],
    ["requireLogTitle-import-type.ts", 1],
  ],
  description:
    "`log.debug`, `audit`, `error` and `emergency` get `details`, not only a title (Oracle marks `details` optional)",
  example: "bad.js",
  preset: "strict",
  sources: [acdvs("log-args"), btonasse("log-args")],
  tierZero: ["0002-options-are-separate-rules"],
  verifications: ["log-title-length"],
} satisfies RuleData;
