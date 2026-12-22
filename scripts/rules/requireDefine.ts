import { help, type RuleData } from "../sources.ts";

export default {
  cases: [
    ["require-only.js", 1],
    ["requireDefineInScript.js", 0],
    ["requireDefineInScript-client.js", 0],
    ["require-lazy-esm.ts", 0],
    ["require-top-level-esm.ts", 0],
    ["require-nested-only.js", 0],
    ["require-lazy-esm-library.ts", 0],
  ],
  description:
    "A file uses `define()`, not a top-level `require([...], cb)`: a library with one loads as `undefined` (verified)",
  details: "A script with `@NScriptType` is `requireDefineInScript`'s.",
  preset: "recommended",
  sources: [help("invalid script example", "section_4527901694")],
  verifications: ["library-load-define-shapes"],
} satisfies RuleData;
