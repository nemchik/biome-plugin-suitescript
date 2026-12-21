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
    ["requireApiVersion.js", 1],
    ["requireApiVersion-empty.js", 1],
    ["requireApiVersion-invalid.js", 1],
    ["requireApiVersion-invalid-second-tag.js", 1],
    ["requireValidApiVersion-library.js", 1],
    ["requireValidApiVersion-client.js", 0],
    ["requireApiVersion-case.js", 0],
    ["tags-missing.ts", 0],
    ["tags-plain-block.js", 0],
    ["tags-ok.js", 0],
    ["lib.ts", 0],
  ],
  description:
    "A server script with `@NScriptType` declares `@NApiVersion`, and no file gives the tag an empty or invalid value (NetSuite refuses each, verified)",
  preset: "minimal",
  sources: [
    upgrade(),
    help("JSDoc tags", "bridgehead_4387808822"),
    help("validation errors", "section_4503568059"),
    acdvs("api-version"),
    btonasse("api-version"),
    suitescriptCompat("require-entrypoint-jsdoc"),
  ],
  splitFrom: "requireApiVersion",
  tierZero: ["0016-minimal-reports-only-verified-unrunnable-files"],
  verifications: [
    "missing-apiversion-tag",
    "apiversion-invalid-value",
    "apiversion-tag-in-library-body",
    "library-load-tags-and-modules",
    "unrunnable-entry-scripts",
  ],
} satisfies RuleData;
