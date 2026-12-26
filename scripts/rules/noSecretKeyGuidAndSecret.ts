import { help, type RuleData, typings } from "../sources.ts";

export default {
  cases: [
    ["r-server.js", 1],
    ["noSecretKeyGuidAndSecret.js", 2],
    ["matrix-split-calls.js", 1],
    ["traced-calls.js", 2],
    ["traced-calls-named.js", 2],
    ["traced-calls-untraced.js", 0],
    ["traced-calls-own.js", 0],
    ["options-computed-keys.js", 2],
  ],
  description:
    "`https.createSecretKey` and `crypto.createSecretKey` take `guid` or `secret`, not both",
  details:
    "Only an `https` or `crypto` that the file traces to `N/https` or `N/crypto` is checked, not a helper function's parameter of that name.",
  preset: "recommended",
  sources: [
    typings("https"),
    help("https.createSecretKey", "section_4418247967"),
  ],
  verifications: ["crypto-api-secret"],
} satisfies RuleData;
