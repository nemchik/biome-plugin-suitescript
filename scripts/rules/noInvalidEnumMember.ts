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
    'Members that a NetSuite account was seen to have, though the type definitions omit them, are not reported. The list can still lack a real member. [Oracle says](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_1510878994.html) of `query.Type`: "Depending on your account, role, and enabled features, some of these values may not be available." Its members were read under three sets of permissions, so a name that neither the type definitions nor those runs have is reported even where it exists. So is a currency in `Currency` of `N/format/i18n` that the type definitions lack, because that enum depends on the account.',
  preset: "strict",
  sources: [typingsDirectory()],
  verifications: [
    "crypto-hashalg",
    "serverwidget-options",
    "record-type-members",
    "module-enum-entries",
    "query-type-members",
    "query-type-members-more",
  ],
} satisfies RuleData;
