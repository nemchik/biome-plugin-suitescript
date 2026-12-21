import { help, type RuleData } from "../sources.ts";

export default {
  cases: [
    ["minimal-nested-define-inner-entry.js", 0],
    ["minimal-nested-define-outer-entry.js", 1],
    ["minimal-second-define.js", 0],
    ["noNestedDefineInScript.js", 1],
    ["noNestedDefineInScript-after-return.js", 0],
    ["noNestedDefineInScript-after-throw.js", 0],
    ["noNestedDefineInScript-client.js", 0],
    ["noNestedDefineInScript-esm.js", 0],
    ["noNestedDefineInScript-getter.js", 1],
    ["noNestedDefineInScript-in-function.js", 0],
    ["noNestedDefineInScript-in-if.js", 0],
    ["noNestedDefineInScript-library.js", 0],
    ["noNestedDefineInScript-import-equals.ts", 0],
    ["noNestedDefineInScript-named.js", 0],
    ["noNestedDefineInScript-untagged-inner-entry.js", 0],
    ["noNestedDefineInScript-untagged.js", 0],
    ["noNestedDefineInScript-user-event.js", 1],
    ["r-defines.js", 0],
    ["good.js", 0],
  ],
  description:
    'A server script with `@NScriptType` has no anonymous `define()` statement directly in its `define()` factory (every run fails with "Mismatched anonymous define() module", verified)',
  example: "noNestedDefineInScript.js",
  preset: "minimal",
  sources: [help("entry point validation", "chapter_4527904430")],
  splitFrom: "noMultipleDefine",
  tierZero: ["0016-minimal-reports-only-verified-unrunnable-files"],
  verifications: ["compiled-entry-point-shapes"],
} satisfies RuleData;
