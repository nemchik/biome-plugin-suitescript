import {
  acdvs,
  btonasse,
  help,
  type RuleData,
  suitescriptCompat,
  upgrade,
} from "../sources.ts";

export default {
  cases: [
    ["requireApiVersion.js", 0],
    ["requireApiVersion-empty.js", 0],
    ["requireApiVersion-invalid.js", 0],
    ["requireValidApiVersion-client.js", 1],
    ["requireValidApiVersion-library.js", 0],
    ["requireApiVersion-case.js", 0],
    ["requireScriptType-name-case.js", 0],
    ["tags-missing.ts", 1],
    ["tags-bad.js", 0],
    ["tags-ok.js", 0],
    ["factory-callback.js", 0],
    ["lib.ts", 0],
    ["requireApiVersion-second-tag.js", 1],
    ["requireApiVersion-same-tag.js", 1],
    ["requireApiVersion-invalid-second-tag.js", 1],
    ["tags-plain-block.js", 1],
  ],
  description:
    "A client script, or a script known only by its entry points or a bad `@NScriptType`, declares `@NApiVersion`, once per JSDoc block",
  details: [
    "Reported when the tag is missing in a client script, in a file whose `@NScriptType` is empty or invalid, or in a script whose entry points imply a script type; and when a JSDoc block has a second `@NApiVersion` (SDF and NetSuite use the first, verified).",
    "A server script with `@NScriptType` and a missing tag, and an empty or invalid value in any file, are `requireValidApiVersion`'s.",
  ].join("\n\n"),
  preset: "recommended",
  sources: [
    upgrade(),
    help("JSDoc tags", "bridgehead_4387808822"),
    help("validation errors", "section_4503568059"),
    acdvs("api-version"),
    btonasse("api-version"),
    suitescriptCompat("require-entrypoint-jsdoc"),
  ],
  verifications: [
    "apiversion-invalid-value",
    "sdf-validate-tags",
    "apiversion-tag-in-library-body",
    "script-record-api-version",
    "missing-apiversion-tag",
  ],
} satisfies RuleData;
