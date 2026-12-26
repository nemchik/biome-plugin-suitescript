import {
  help,
  type RuleData,
  TYPINGS_COMMIT,
  TYPINGS_RESULTS,
  TYPINGS_SHA,
} from "../sources.ts";

export default {
  cases: [
    // How a body can end: each function that can end without a value, and none that cannot.
    ["requireClientValidateReturn-paths.js", 16],
    ["requireClientValidateReturn-quiet.js", 0],
    // How a script returns its validators, untagged and in TypeScript too.
    ["requireClientValidateReturn-shapes.js", 4],
    ["requireClientValidateReturn-methods.js", 2],
    ["requireClientValidateReturn-es.ts", 2],
    ["matrix-client-exports.js", 1],
    // Validators returned, exported or set under another name than the function has.
    ["requireClientValidateReturn-other-name.js", 4],
    ["requireClientValidateReturn-shorthand.js", 2],
    ["requireClientValidateReturn-exports.js", 2],
    ["requireClientValidateReturn-module-exports.js", 2],
    ["requireClientValidateReturn-es-other-name.ts", 2],
    // Every validator noCommentOnlyEntryPoints skips.
    ["noCommentOnlyEntryPoints-comments.js", 5],
    ["entry-points-unreturned.js", 1],
    // Outside the first define, where NetSuite never calls a function.
    ["classification-top-level-functions.js", 0],
    ["classification-later-define-functions.js", 0],
    // The classification matrix: tagged and untagged; AMD at top level, in the first
    // and a later define; ES modules with and without an N/ import; .js and .cjs.
    ["matrix-es-and-define.js", 0],
    ["matrix-tagged-client-es.js", 2],
    ["matrix-tagged-client-es-netsuite.js", 2],
    ["matrix-tagged-client-no-define.cjs", 0],
    ["matrix-tagged-client.cjs", 1],
    ["matrix-tagged-server-amd.js", 0],
    ["matrix-tagged-server-es.js", 0],
    ["matrix-untagged-amd.js", 2],
    ["matrix-untagged-client-es.js", 0],
    ["matrix-untagged-client-es-netsuite.js", 2],
    ["matrix-untagged.cjs", 0],
    // An invalid @NScriptType makes an ES module with no N/ import SuiteScript too.
    ["matrix-invalid-tag-es.js", 1],
    ["matrix-renamed-client.js", 2],
    // A factory given by name (#286), and two identical defines (#287).
    ["named-factory-client.js", 2],
    ["identical-defines.js", 1],
    ["matrix-returned-object-reused-untagged.js", 0],
    ["entry-point-class-members-client.js", 1],
  ],
  description:
    "`saveRecord` and `validate*` return a value on every path, or NetSuite blocks the save or the change, and none of them is `async`",
  details: [
    "The block without a value is verified for `saveRecord` and `validateField`. That NetSuite blocks a `validateLine`, `validateInsert` or `validateDelete` without one the same way is unverified. NetSuite treats the promise an `async` one returns as true (verified for all five).",
    "A function with another name is checked too when the module returns, exports or sets it as a validator: `return { saveRecord: checkSave }`, or `exports.saveRecord = checkSave` (that NetSuite reads `exports` is verified for server scripts, not for client scripts). The rule cannot follow a function that comes from a call (`saveRecord: wrap(checkSave)`), another object (`saveRecord: Handler.saveRecord`), a class or another file, or a variable that is assigned again.",
  ].join("\n\n"),
  example: "client-validate.js",
  preset: "recommended",
  sources: [
    {
      label: `headintheclouddev \`N/types\` (commit ${TYPINGS_SHA.slice(0, 7)})`,
      tier: 2,
      url: `${TYPINGS_COMMIT}N/types.d.ts#L151-L160`,
    },
    {
      label: "headintheclouddev verification: async entry points",
      tier: 2,
      url: `${TYPINGS_RESULTS}async-entry-points.md`,
    },
    help("saveRecord", "section_4410693749"),
    help("validateField", "section_4410693152"),
  ],
  verifications: ["client-validate-async", "client-validate-no-return"],
} satisfies RuleData;
