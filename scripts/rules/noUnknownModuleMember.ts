import { type RuleData, typingsDirectory } from "../sources.ts";

export default {
  cases: [
    ["r-typings.js", 1],
    ["r-typings-es.ts", 1],
    ["r-realworld.js", 0],
    ["r-export-gaps.js", 0],
  ],
  description:
    "Only members the type definitions export are read from an `N/` module (`record.loadRecord` is not one)",
  preset: "recommended",
  sources: [typingsDirectory()],
} satisfies RuleData;
