import { type RuleData, typingsDirectory } from "../sources.ts";

export default {
  cases: [
    ["r-typings.js", 2],
    ["r-hashalg.js", 1],
    ["r-record-type.js", 1],
    ["r-server.js", 2],
    ["matrix-mixed-import.ts", 1],
    ["matrix-split-calls-response.js", 1],
  ],
  description:
    "A member of a module enum (`record.Type.CUSTOMR`) is one the type definitions list",
  preset: "strict",
  sources: [typingsDirectory()],
  verifications: [
    "crypto-hashalg",
    "serverwidget-options",
    "record-type-members",
  ],
} satisfies RuleData;
