import { help, type RuleData, typings } from "../sources.ts";

export default {
  cases: [
    ["r-server.js", 4],
    ["r-define-variable.js", 0],
    ["r-realworld.js", 0],
    ["own-define-search-column.js", 0],
    ["matrix-split-after-dot.js", 1],
  ],
  description:
    "Required `createColumn`/`createCondition`/`createSort` options (`fieldId` or `formula`, `type` with `formula`, ...) are present",
  preset: "recommended",
  sources: [typings("query"), help("Query.createColumn", "section_1510780373")],
} satisfies RuleData;
