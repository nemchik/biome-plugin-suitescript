import {
  type RuleData,
  TYPINGS_COMMIT,
  TYPINGS_RESULTS,
  TYPINGS_SHA,
  upgrade,
} from "../sources.ts";

export default {
  cases: [["noErrorInstanceof.js", 2]],
  description:
    "No `e instanceof Error` on a caught value: NetSuite errors are not instances of `Error` (verified), so check `e.type === 'error.SuiteScriptError'`",
  preset: "recommended",
  sources: [
    upgrade(
      "upgrade skill (conversion guide, property mapping)",
      "references/conversion-guide.md",
    ),
    upgrade("upgrade skill (error handling, key changes)"),
    {
      label: `headintheclouddev \`N/error\` (commit ${TYPINGS_SHA.slice(0, 7)})`,
      tier: 2,
      url: `${TYPINGS_COMMIT}N/error.d.ts#L16-L22`,
    },
    {
      label: "headintheclouddev verification: SuiteScriptError shape",
      tier: 2,
      url: `${TYPINGS_RESULTS}error-suitescripterror-shape.md`,
    },
  ],
} satisfies RuleData;
