import { acdvs, btonasse, type RuleData } from "../sources.ts";

export default {
  cases: [["log-local-binding.js", 1]],
  description:
    "...needs `details` (Oracle marks it optional, so this house style is in `all` only)",
  example: "bad.js",
  preset: "all",
  sources: [acdvs("log-args"), btonasse("log-args")],
  tierZero: ["0002-options-are-separate-rules"],
} satisfies RuleData;
