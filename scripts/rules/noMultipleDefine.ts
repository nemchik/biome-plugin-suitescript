import { help, type RuleData } from "../sources.ts";

export default {
  cases: [
    ["minimal-second-define.js", 1],
    ["r-defines.js", 1],
  ],
  description:
    "A module calls `define()` only once (Oracle requires it of a script; NetSuite uses what the first returns and silently ignores what the rest return, verified)",
  preset: "recommended",
  sources: [
    help("entry point validation", "chapter_4527904430"),
    help("validation errors", "section_4503568059"),
  ],
  verifications: ["unrunnable-entry-scripts", "library-load-define-shapes"],
} satisfies RuleData;
