import { help, type RuleData, safe } from "../sources.ts";

export default {
  cases: [
    ["es-exports-star.js", 1],
    ["declared-server.js", 1],
    ["noUnavailableServerGlobals-server.js", 14],
    ["noUnavailableServerGlobals-all.js", 123],
    ["noUnavailableServerGlobals-console.js", 7],
    ["noUnavailableServerGlobals-client.js", 0],
    ["noUnavailableServerGlobals-library.js", 0],
    ["noUnavailableServerGlobals-checked.js", 0],
    ["noUnavailableServerGlobals-unchecked.js", 17],
    ["noUnavailableServerGlobals-unreached.js", 0],
    ["noUnavailableServerGlobals-reached.js", 18],
    ["noUnavailableServerGlobals-hoisted.js", 3],
    ["noUnavailableServerGlobals-assigned.js", 1],
    ["noUnavailableServerGlobals-crypto-unreached.js", 0],
    ["noUnavailableServerGlobals-names.js", 0],
    ["noUnavailableServerGlobals-types.ts", 2],
    ["noUnavailableServerGlobals-crypto.js", 5],
    ["noUnavailableServerGlobals-umd.js", 1],
    ["noUnavailableServerGlobals-umd-commonjs.js", 0],
    ["noUnavailableServerGlobals-umd-typescript.js", 0],
    // The classification matrix: tagged and untagged; AMD at top level, in the first
    // and a later define; ES modules with and without an N/ import; .js and .cjs.
    ["matrix-es-and-define.js", 0],
    ["matrix-tagged-client-es.js", 0],
    ["matrix-tagged-client-es-netsuite.js", 0],
    ["matrix-tagged-client-no-define.cjs", 0],
    ["matrix-tagged-client.cjs", 0],
    ["matrix-tagged-server-amd.js", 4],
    ["matrix-tagged-server-es.js", 2],
    ["matrix-untagged-amd.js", 0],
    ["matrix-untagged-client-es.js", 0],
    ["matrix-untagged-client-es-netsuite.js", 0],
    ["matrix-untagged.cjs", 2],
  ],
  description:
    "No browser or Node global that server scripts don't have (`console`, `window`, `fetch`, `Buffer`, `setTimeout`, ...)",
  details:
    'Every global it reports is verified as missing in a RESTlet and a Suitelet. That the other server script types lack the same ones is unverified, and so is the ReferenceError for any name but `console` and `fetch`. Code that a server never reaches is not reported: inside `if (typeof window !== "undefined")`, for example, no name is, because the server has no `window`. A check of a name the server has, such as `alert`, does not count. `if (window)` throws on a server, so `window` is reported there and the code behind it is not.',
  example: "side-server.js",
  preset: "recommended",
  sources: [
    safe(),
    safe("SAFE guide quick reference", "quick-reference.md"),
    help("FAQ", "chapter_N3917921"),
  ],
  verifications: [
    "server-globals-browser-node",
    "server-globals-browser-node-suitelet",
    "server-alert-call",
    "server-console",
  ],
} satisfies RuleData;
