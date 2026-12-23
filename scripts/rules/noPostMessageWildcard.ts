import { owasp, type RuleData } from "../sources.ts";

export default {
  cases: [
    ["r-client.js", 1],
    ["matrix-split-calls-client.js", 1],
    ["matrix-split-after-dot-client.js", 1],
  ],
  description: "No `'*'` target origin in `postMessage`",
  preset: "recommended",
  sources: [owasp()],
} satisfies RuleData;
