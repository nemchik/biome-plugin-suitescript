import { acdvs, btonasse, type RuleData } from "../sources.ts";

export default {
  cases: [
    ["preferMatchingModuleNames-underscore.js", 3],
    ["preferMatchingModuleNames-import.js", 2],
    ["preferMatchingModuleNames-import-default.js", 2],
    ["define-rest-parameter.js", 1],
    ["define-this-parameter.ts", 1],
    ["matrix-mixed-import.ts", 1],
    ["matrix-this-parameter.ts", 1],
    ["preferMatchingModuleNames-import-type.ts", 0],
    ["preferMatchingModuleNames-named-factory.js", 1],
    ["preferMatchingModuleNames-factory-not-followed.js", 0],
    ["preferMatchingModuleNames-later-named-factory.js", 1],
  ],
  description:
    "Conventional identifier per `N/` module (`N/record` -> `record`, or `_record` when unused)",
  details:
    "In a file's first `define()`, a factory given by name is followed to its function when the name can hold no other. A factory in parentheses, one built by a call and a UMD wrapper's parameter are not.\n\nThe name of an `import type` is not checked: it loads no module, and beside a `define` it can need to differ, since `(record: typeof record)` refers to itself.",
  example: "bad.js",
  preset: "strict",
  sources: [acdvs("module-vars"), btonasse("module-vars")],
} satisfies RuleData;
