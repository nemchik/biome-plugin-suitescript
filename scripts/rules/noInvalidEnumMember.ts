import { type RuleData, typingsDirectory } from "../sources.ts";

export default {
  cases: [
    ["r-typings.js", 2],
    ["r-hashalg.js", 1],
    ["r-record-type.js", 1],
    ["r-enum-entries.js", 5],
    ["r-server.js", 2],
    ["matrix-mixed-import.ts", 1],
    ["matrix-split-calls-response.js", 1],
  ],
  description:
    "A member of a module enum (`record.Type.CUSTOMR`) is one the type definitions list",
  details:
    "Members that a NetSuite account was seen to have, though the type definitions omit them, are not reported. The list can still lack a real member: which ones `query.Type` has depends on the role the script runs as, so a name neither the type definitions nor the verification lists (`query.Type.SALES_ORDER` is one) is reported even where it exists. So is a currency in `Currency` of `N/format/i18n` that the type definitions lack, because that enum depends on the account.",
  preset: "strict",
  sources: [typingsDirectory()],
  verifications: [
    "crypto-hashalg",
    "serverwidget-options",
    "record-type-members",
    "module-enum-entries",
  ],
} satisfies RuleData;
