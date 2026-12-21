import { help, type RuleData } from "../sources.ts";

export default {
  cases: [
    ["requireDefineInScript.js", 1],
    ["requireDefineInScript-client.js", 1],
    ["require-lazy-esm.ts", 0],
    ["require-top-level-esm.ts", 0],
    ["require-nested-only.js", 0],
    ["require-only.js", 0],
    ["good.js", 0],
  ],
  description:
    "A script with `@NScriptType` (server or client) uses `define()`, not a top-level `require([...], cb)` (NetSuite refuses its script record, verified)",
  preset: "minimal",
  sources: [help("invalid script example", "section_4527901694")],
  splitFrom: "noRequireInsteadOfDefine",
  tierZero: ["0016-minimal-reports-only-verified-unrunnable-files"],
  verifications: ["client-recalc-entry-point", "unrunnable-entry-scripts"],
} satisfies RuleData;
