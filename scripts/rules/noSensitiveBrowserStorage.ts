import { owasp, type RuleData } from "../sources.ts";

export default {
  cases: [
    ["r-client.js", 2],
    // Missed: a call split over lines (#323).
    ["matrix-split-calls-client.js", 0],
  ],
  description:
    "No token- or password-named key in `localStorage`/`sessionStorage.setItem`",
  preset: { optIn: "it guesses from the key name" },
  sources: [owasp()],
  tierZero: ["0005-guessing-rules-are-in-no-preset"],
} satisfies RuleData;
