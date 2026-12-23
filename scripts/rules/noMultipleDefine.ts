import { help, type RuleData } from "../sources.ts";

export default {
  cases: [
    ["minimal-nested-define-inner-entry.js", 1],
    ["minimal-nested-define-outer-entry.js", 0],
    ["minimal-second-define.js", 1],
    ["noNestedDefineInScript.js", 0],
    ["noNestedDefineInScript-after-return.js", 1],
    ["noNestedDefineInScript-after-throw.js", 1],
    ["noNestedDefineInScript-client.js", 1],
    ["noNestedDefineInScript-declare-library.ts", 1],
    ["noNestedDefineInScript-declare.ts", 0],
    ["noNestedDefineInScript-esm.js", 1],
    ["noNestedDefineInScript-function-factory.js", 0],
    ["noNestedDefineInScript-getter.js", 0],
    ["noNestedDefineInScript-in-function.js", 1],
    ["noNestedDefineInScript-in-if.js", 1],
    ["noNestedDefineInScript-library.js", 1],
    ["noNestedDefineInScript-local-const.js", 0],
    ["noNestedDefineInScript-local-function.js", 0],
    ["noNestedDefineInScript-local-param.js", 0],
    ["noNestedDefineInScript-import-equals.ts", 1],
    ["noNestedDefineInScript-named.js", 1],
    ["noNestedDefineInScript-untagged-inner-entry.js", 1],
    ["noNestedDefineInScript-untagged.js", 1],
    ["noNestedDefineInScript-user-event.js", 1],
    ["noNestedDefineInScript-var-global.js", 0],
    ["noNestedDefineInScript-var-local.js", 0],
    ["r-defines.js", 1],
  ],
  description:
    "A module calls `define()` only once: NetSuite uses what the first returns and ignores the rest",
  details:
    "Oracle requires one `define` of a script. A nested one can make every run fail (verified).",
  example: "minimal-second-define.js",
  preset: "recommended",
  sources: [
    help("entry point validation", "chapter_4527904430"),
    help("validation errors", "section_4503568059"),
  ],
  verifications: [
    "unrunnable-entry-scripts",
    "library-load-define-shapes",
    "compiled-entry-point-shapes",
  ],
} satisfies RuleData;
