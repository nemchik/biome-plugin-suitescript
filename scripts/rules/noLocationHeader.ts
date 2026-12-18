import { owasp, type RuleData } from "../sources.ts";

export default {
  cases: [["r-server.js", 1]],
  description: "No `Location` header built from a variable; use `N/redirect`",
  preset: {
    optIn:
      "the value may already be validated, and the skill's references still set `Location` after sanitising it",
  },
  sources: [owasp()],
  tierZero: ["0005-guessing-rules-are-in-no-preset"],
} satisfies RuleData;
