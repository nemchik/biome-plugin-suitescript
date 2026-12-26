import { type RuleData, typingsDirectory } from "../sources.ts";

export default {
  cases: [
    ["r-typings.js", 2],
    ["r-hashalg.js", 1],
    ["r-record-type.js", 1],
    ["r-enum-entries.js", 4],
    ["r-enum-entries-import.js", 1],
    ["r-server.js", 2],
    ["matrix-mixed-import.ts", 1],
    ["matrix-split-calls-response.js", 1],
  ],
  description:
    "A member of a module enum (`record.Type.CUSTOMR`) is one the type definitions list",
  details:
    "Members that a NetSuite account was seen to have, though the type definitions omit them, are not reported. Two enums are not checked at all, because no one list of their members is right everywhere: `query.Type`, whose members changed with the role's permissions in our runs (\"Depending on your account, role, and enabled features, some of these values may not be available\", says [Oracle's page](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_1510878994.html)) and `Currency` of `N/format/i18n` (its values depend on the company, say the type definitions). So a misspelled name in either is not reported.",
  preset: "strict",
  sources: [typingsDirectory()],
  verifications: [
    "crypto-hashalg",
    "serverwidget-options",
    "record-type-members",
    "module-enum-entries",
    "query-type-members",
    "query-type-members-administrator",
    "query-type-members-more",
  ],
} satisfies RuleData;
