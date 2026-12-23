import { owasp, type RuleData } from "../sources.ts";

export default {
  cases: [
    ["r-server.js", 1],
    ["matrix-split-after-dot.js", 1],
  ],
  description:
    "A literal `Set-Cookie` value has `HttpOnly`, `Secure` and `SameSite`",
  preset: {
    optIn:
      "only a literal or a call's text is checked, so a cookie built elsewhere is missed and a helper call can be reported",
  },
  sources: [owasp()],
  tierZero: ["0005-guessing-rules-are-in-no-preset"],
  verifications: ["suitelet-set-cookie"],
} satisfies RuleData;
