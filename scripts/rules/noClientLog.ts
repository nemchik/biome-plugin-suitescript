import { help, type RuleData } from "../sources.ts";

export default {
  cases: [
    ["declared-client.js", 1],
    ["matrix-split-calls-client.js", 1],
  ],
  description:
    "`log.*` is ignored in client scripts attached to a form (verified); use `console`",
  example: "client-validate.js",
  preset: {
    optIn:
      "it guesses: it cannot tell a form-level deployment, where `log.*` is ignored, from a record-level one, where it works",
  },
  sources: [help("N/log", "section_4574548135")],
  tierZero: ["0005-guessing-rules-are-in-no-preset"],
  verifications: ["client-log-form-level"],
} satisfies RuleData;
