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
    // An entry point returned, exported or set on `exports` under another name.
    ["entry-point-other-name-es.js", 1],
    ["entry-point-other-name-exports.js", 1],
    ["entry-point-other-name-named-factory.js", 1],
    ["entry-point-other-name-restlet.js", 3],
    ["entry-point-other-name-unreadable.js", 2],
    ["matrix-renamed-map-reduce.js", 1],
    ["matrix-renamed-restlet.js", 1],
    ["matrix-renamed-suitelet.js", 1],
    ["matrix-renamed-user-event.js", 1],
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
