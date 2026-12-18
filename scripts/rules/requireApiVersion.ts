import { acdvs, btonasse, help, type RuleData, upgrade } from "../sources.ts";

export default {
  cases: [
    ["requireApiVersion.js", 1],
    ["requireApiVersion-empty.js", 1],
    ["requireApiVersion-invalid.js", 1],
    ["requireApiVersion-case.js", 0],
    ["requireScriptType-name-case.js", 0],
    ["tags-missing.ts", 1],
    ["tags-bad.js", 0],
    ["tags-ok.js", 0],
    ["factory-callback.js", 0],
    ["lib.ts", 0],
    ["requireApiVersion-second-tag.js", 1],
    ["requireApiVersion-same-tag.js", 1],
    ["tags-plain-block.js", 1],
  ],
  description:
    "A script (tagged `@NScriptType`, or with entry points) declares `@NApiVersion` with a valid value, and no JSDoc block has a second `@NApiVersion` (SDF and NetSuite use the first, verified; a file with no tag is read as SuiteScript 1.0 and fails at run, and an invalid value is refused on upload and at script record creation, verified)",
  preset: "recommended",
  sources: [
    upgrade(),
    help("JSDoc tags", "bridgehead_4387808822"),
    help("validation errors", "section_4503568059"),
    acdvs("api-version"),
    btonasse("api-version"),
  ],
  verifications: [
    "apiversion-invalid-value",
    "sdf-validate-tags",
    "apiversion-tag-in-library-body",
    "script-record-api-version",
    "missing-apiversion-tag",
  ],
} satisfies RuleData;
