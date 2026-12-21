import { help, type RuleData } from "../sources.ts";

export default {
  cases: [
    ["entry-points-unreturned.js", 1],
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
    // Only a valid @NScriptType makes an ES module with no N/ import a script.
    ["matrix-invalid-tag-es.js", 0],
  ],
  description: "A returned entry point with an empty body",
  example: "tags-bad.js",
  preset: "recommended",
  sources: [help("script architecture", "subsect_0804042112")],
} satisfies RuleData;
