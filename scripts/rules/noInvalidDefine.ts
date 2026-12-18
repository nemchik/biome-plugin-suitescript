import { amd, type RuleData } from "../sources.ts";

export default {
  cases: [["define-shapes.js", 5]],
  description:
    "`define()` has one of the valid AMD shapes (a function or object factory, an optional name and dependency array)",
  preset: "recommended",
  sources: [amd("no-invalid-define")],
} satisfies RuleData;
