import { type RuleData, typingsDirectory } from "../sources.ts";

export default {
  cases: [
    ["r-typings.js", 4],
    ["r-typings-es.ts", 1],
    ["r-define-variable.js", 1],
    ["define-this-parameter.ts", 1],
    ["matrix-mixed-import.ts", 1],
    ["matrix-split-calls.js", 1],
    ["matrix-this-parameter.ts", 1],
    ["messages-split-calls.js", 2],
  ],
  description:
    "Every required option of a module function (`record.load`, `search.create`, `email.send`, ...) is present",
  preset: "recommended",
  sources: [typingsDirectory()],
} satisfies RuleData;
