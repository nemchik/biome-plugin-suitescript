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
  ],
  description:
    "Conventional identifier per `N/` module (`N/record` -> `record`, or `_record` when unused)",
  example: "bad.js",
  preset: "strict",
  sources: [acdvs("module-vars"), btonasse("module-vars")],
} satisfies RuleData;
