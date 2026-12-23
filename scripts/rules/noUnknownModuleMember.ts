import { type RuleData, typingsDirectory } from "../sources.ts";

export default {
  cases: [
    ["r-typings.js", 1],
    ["r-typings-es.ts", 1],
    ["r-realworld.js", 0],
    ["r-export-gaps.js", 0],
    ["noUnknownModuleMember-import.js", 3],
    ["noUnknownModuleMember-import.ts", 2],
    ["noUnknownModuleMember-import-default.js", 3],
    ["define-this-parameter.ts", 0],
    ["matrix-mixed-import.ts", 1],
    ["matrix-split-calls-client.js", 1],
    ["matrix-split-calls.js", 1],
  ],
  description:
    "Only members the type definitions export are read or imported from an `N/` module (`record.loadRecord` is not one)",
  details:
    "A misspelled member is `undefined` when the script runs, so this is an error. The type definitions can lag a NetSuite release: a member Oracle added recently can be reported although it exists. Ignore that report with `// biome-ignore lint/plugin: your reason`.",
  preset: "recommended",
  sources: [typingsDirectory()],
} satisfies RuleData;
