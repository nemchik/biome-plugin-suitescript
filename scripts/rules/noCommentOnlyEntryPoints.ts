import { help, type RuleData } from "../sources.ts";

export default {
  cases: [
    ["noCommentOnlyEntryPoints-comments.js", 3],
    ["matrix-client-exports.js", 1],
    ["entry-points-unreturned.js", 0],
    // Outside the first define, where NetSuite never calls a function.
    ["classification-top-level-functions.js", 0],
    ["classification-later-define-functions.js", 0],
    // The first define's empty pageInit; the later define's execute is not an entry point.
    ["good.js", 1],
    // The classification matrix: tagged and untagged; AMD at top level, in the first
    // and a later define; ES modules with and without an N/ import; .js and .cjs.
    ["matrix-es-and-define.js", 0],
    ["matrix-tagged-client-es.js", 2],
    ["matrix-tagged-client-es-netsuite.js", 2],
    ["matrix-tagged-client-no-define.cjs", 0],
    ["matrix-tagged-client.cjs", 1],
    ["matrix-tagged-server-amd.js", 1],
    ["matrix-tagged-server-es.js", 1],
    ["matrix-untagged-amd.js", 1],
    ["matrix-untagged-client-es.js", 0],
    ["matrix-untagged-client-es-netsuite.js", 2],
    ["matrix-untagged.cjs", 1],
    // An invalid @NScriptType makes an ES module with no N/ import SuiteScript too.
    ["matrix-invalid-tag-es.js", 1],
    ["matrix-this-parameter-es.ts", 1],
    // An entry point returned, exported or set on `exports` under another name.
    ["entry-point-other-name-es.js", 1],
    ["entry-point-other-name-exports.js", 1],
    ["matrix-renamed-client.js", 1],
    ["matrix-renamed-map-reduce.js", 1],
    ["matrix-renamed-user-event.js", 1],
    // A factory given by name (#286), and two identical defines (#287).
    ["named-factory-client.js", 1],
    ["identical-defines.js", 1],
  ],
  description: "No returned entry point whose body holds only comments",
  details: [
    "`saveRecord` and `validate*` are `requireClientValidateReturn`'s, and a body with no comment is Biome's `noEmptyBlockStatements`'.",
    "A function set on `exports` or `module.exports` is checked too. That NetSuite reads them is verified for a Suitelet, and `exports` for a scheduled script; for client scripts it is unverified.",
  ].join("\n\n"),
  example: "tags-bad.js",
  preset: "recommended",
  sources: [help("script architecture", "subsect_0804042112")],
} satisfies RuleData;
