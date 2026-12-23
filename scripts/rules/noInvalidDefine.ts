import { amd, type RuleData } from "../sources.ts";

export default {
  cases: [
    ["define-shapes.js", 5],
    ["own-define-class-var.js", 1],
    ["own-define-export-default.js", 0],
    ["own-define-given-global-assert.ts", 2],
    ["own-define-given-global.js", 8],
    ["own-define-import-equals.ts", 0],
    ["own-define-other-scope.js", 2],
    ["own-define-scopes.ts", 0],
  ],
  description:
    "`define()` has one of the valid AMD shapes (a function or object factory, an optional name and dependency array)",
  preset: "recommended",
  sources: [amd("no-invalid-define")],
} satisfies RuleData;
