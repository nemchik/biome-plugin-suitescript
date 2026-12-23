import { help, type RuleData, typings } from "../sources.ts";

export default {
  cases: [
    ["r-server.js", 1],
    ["noSecretKeyGuidAndSecret.js", 2],
    // Missed: a call split over lines (#323).
    ["matrix-split-calls.js", 0],
  ],
  description:
    "`https.createSecretKey` and `crypto.createSecretKey` take `guid` or `secret`, not both",
  preset: "recommended",
  sources: [
    typings("https"),
    help("https.createSecretKey", "section_4418247967"),
  ],
  verifications: ["crypto-api-secret"],
} satisfies RuleData;
