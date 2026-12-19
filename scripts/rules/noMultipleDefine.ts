import { help, type RuleData } from "../sources.ts";

export default {
  cases: [
    ["minimal-second-define.js", 1],
    ["r-defines.js", 1],
  ],
  description:
    "A script calls `define()` only once (Oracle requires it; NetSuite runs the first and silently ignores the rest, verified)",
  preset: "recommended",
  sources: [
    help("entry point validation", "chapter_4527904430"),
    help("validation errors", "section_4503568059"),
  ],
  verifications: ["unrunnable-entry-scripts", "library-load-define-shapes"],
} satisfies RuleData;
