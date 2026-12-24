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
    // Not `onSave`, whose object goes to a wrapper.
    ["entry-point-other-name-unreadable.js", 1],
    ["matrix-renamed-map-reduce.js", 1],
    ["matrix-renamed-restlet.js", 1],
    ["matrix-renamed-suitelet.js", 1],
    ["matrix-renamed-user-event.js", 1],
    ["noEntryPointPositionalParams-named-factory.js", 1],
    ["noEntryPointPositionalParams-later-define.js", 0],
    ["entry-point-other-name-own-name.js", 1],
    ["entry-point-other-name-shapes.ts", 2],
    ["entry-point-other-name-factory-exports.js", 1],
    ["entry-point-other-name-typed-copy.ts", 1],
    ["entry-point-other-name-local-copy.js", 1],
    ["entry-point-other-name-local-copy-es.js", 1],
    ["entry-point-second-argument.js", 2],
    // Ways the script itself reaches an entry point (#385).
    ["noEntryPointPositionalParams-this.js", 1],
    ["noEntryPointPositionalParams-destructured.js", 1],
    ["noEntryPointPositionalParams-destructured-rest.js", 0],
    ["noEntryPointPositionalParams-computed-call.js", 0],
    ["noEntryPointPositionalParams-wrapped.js", 0],
    ["noEntryPointPositionalParams-wrapped-variable.js", 0],
    ["noEntryPointPositionalParams-module-exports.js", 0],
    ["noEntryPointPositionalParams-this-wrapped.js", 0],
    ["noEntryPointPositionalParams-assigned.js", 0],
    ["noEntryPointPositionalParams-same-name.js", 0],
    ["noEntryPointPositionalParams-only-called.js", 0],
    ["noEntryPointPositionalParams-tested.js", 1],
    ["noEntryPointPositionalParams-exported.js", 2],
    ["noEntryPointPositionalParams-frozen.js", 1],
    ["noEntryPointPositionalParams-outside.js", 1],
    ["noEntryPointPositionalParams-outside-named-factory.js", 0],
    ["noEntryPointPositionalParams-outside-unreadable.js", 1],
    ["noEntryPointPositionalParams-rest.js", 1],
    // An object that a class member or an accessor returns is not the module's.
    ["entry-point-class-members.js", 1],
  ],
  description:
    "No 1.0-style positional parameters on an entry point (`onRequest(request, response)`): it gets one context object",
  details: [
    "The rest are `undefined` (verified). A parameter with a default is not reported, nor is a rest parameter (an empty array), nor a function the script itself may give a second argument: one it calls with two, or uses other than to call it with one argument or to name it for the module (`rows.map(toRow)`, `wrap(doGet)`). That includes a call through `this` or the returned object, and an object given whole to another function (`wrap({ onRequest })`), which may pass more arguments.",
    "A function set on `exports` or `module.exports` is checked too. That NetSuite reads them is verified for a Suitelet, and `exports` for a scheduled script; for client scripts it is unverified.",
  ].join("\n\n"),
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
