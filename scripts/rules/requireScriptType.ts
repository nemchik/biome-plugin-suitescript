import { acdvs, btonasse, help, type RuleData, upgrade } from "../sources.ts";

export default {
  cases: [
    ["requireScriptType.js", 1],
    ["requireScriptType-empty.js", 1],
    ["requireScriptType-invalid.js", 1],
    ["requireScriptType-case.js", 0],
    ["requireScriptType-unsupported.js", 1],
    ["requireScriptType-second-tag.js", 2],
    ["tags-plain-block.js", 1],
    ["requireScriptType-same-tag.js", 1],
    ["requireScriptType-name-case.js", 0],
    ["requireScriptType-record-action.js", 0],
    ["requireScriptType-spa-server.js", 0],
    ["requireScriptType-spa-client.js", 1],
    ["requireScriptType-spa-client-ok.js", 0],
    ["tags-missing.ts", 1],
    ["tags-event-subscriber.js", 0],
    ["tags-ok.js", 0],
    ["tags-bad.js", 0],
    ["factory-callback.js", 0],
    ["lib.ts", 0],
  ],
  description:
    "`@NScriptType` has a valid value (any case; NetSuite rejects four of the values Oracle lists for 2.1), appears once in its block (SDF reads the first), and a script whose entry points imply a type declares it (NetSuite refuses the script record without one, verified)",
  preset: "recommended",
  sources: [
    upgrade(),
    help("JSDoc tags", "bridgehead_4387808822"),
    help("Anatomy of a Script", "section_1510274310"),
    help("validation errors", "section_4503568059"),
    acdvs("script-type"),
    btonasse("script-type"),
  ],
  verifications: [
    "sdf-validate-tags",
    "nscripttype-value-case",
    "spa-client-script-type",
    "custom-gl-plugin-21",
    "missing-scripttype-tag",
  ],
} satisfies RuleData;
