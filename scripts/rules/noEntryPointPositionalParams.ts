import { type RuleData, upgrade } from "../sources.ts";

export default {
  cases: [
    ["noEntryPointPositionalParams.js", 1],
    ["noEntryPointPositionalParams-ue.js", 1],
    ["noEntryPointPositionalParams-untagged.js", 0],
    ["noEntryPointPositionalParams-split.js", 1],
    ["entry-point-this-parameter.ts", 1],
    ["matrix-this-parameter-es.ts", 1],
    ["matrix-this-parameter.ts", 1],
    // Missed: an entry point returned under another name.
    ["matrix-renamed-map-reduce.js", 0],
    ["matrix-renamed-restlet.js", 0],
    ["matrix-renamed-suitelet.js", 0],
    ["matrix-renamed-user-event.js", 0],
    ["noEntryPointPositionalParams-named-factory.js", 1],
    ["noEntryPointPositionalParams-later-define.js", 0],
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
  verifications: ["entry-point-positional-params", "unrunnable-entry-scripts"],
} satisfies RuleData;
