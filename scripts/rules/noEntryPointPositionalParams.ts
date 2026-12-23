import { type RuleData, upgrade } from "../sources.ts";

export default {
  cases: [
    ["noEntryPointPositionalParams.js", 1],
    ["noEntryPointPositionalParams-ue.js", 1],
    ["noEntryPointPositionalParams-untagged.js", 0],
    ["noEntryPointPositionalParams-split.js", 1],
    ["entry-point-this-parameter.ts", 1],
  ],
  description:
    "No 1.0-style positional parameters on an entry point (`onRequest(request, response)`): it gets one context object",
  details: "The rest are `undefined` (verified).",
  preset: "recommended",
  sources: [
    upgrade("upgrade skill", "references/conversion-guide.md"),
    upgrade(
      "upgrade skill: script type changes",
      "references/script-type-changes.md",
    ),
  ],
  verifications: ["entry-point-positional-params"],
} satisfies RuleData;
