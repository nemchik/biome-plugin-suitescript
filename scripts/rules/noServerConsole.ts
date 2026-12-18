import { type RuleData, safe } from "../sources.ts";

export default {
  cases: [
    ["noServerConsole.js", 7],
    ["noServerConsole-client.js", 0],
    ["noServerConsole-library.js", 0],
  ],
  description:
    "`console` is not defined in server scripts, so every `console.*` call throws (verified); use `log.*` (`console` is for client scripts, so Biome's native `noConsole`, which cannot tell them apart, does not fit alongside this rule)",
  preset: "recommended",
  sources: [safe("SAFE guide", "quick-reference.md")],
} satisfies RuleData;
