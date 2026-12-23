import { owasp, type RuleData } from "../sources.ts";

export default {
  cases: [
    ["r-server.js", 1],
    ["matrix-split-after-dot.js", 1],
  ],
  description: "No `Access-Control-Allow-Origin: *` response header",
  preset: "recommended",
  sources: [owasp()],
} satisfies RuleData;
