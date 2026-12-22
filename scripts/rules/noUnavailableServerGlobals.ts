import { help, type RuleData, safe } from "../sources.ts";

export default {
  cases: [
    ["declared-server.js", 1],
    ["noUnavailableServerGlobals-server.js", 14],
    // The classification matrix: tagged and untagged; AMD at top level, in the first
    // and a later define; ES modules with and without an N/ import; .js and .cjs.
    ["matrix-es-and-define.js", 0],
    ["matrix-tagged-client-es.js", 0],
    ["matrix-tagged-client-es-netsuite.js", 0],
    ["matrix-tagged-client-no-define.cjs", 0],
    ["matrix-tagged-client.cjs", 0],
    ["matrix-tagged-server-amd.js", 2],
    ["matrix-tagged-server-es.js", 1],
    ["matrix-untagged-amd.js", 0],
    ["matrix-untagged-client-es.js", 0],
    ["matrix-untagged-client-es-netsuite.js", 0],
    ["matrix-untagged.cjs", 1],
  ],
  description:
    "No browser or Node global that does not exist in server scripts (`document`, `window`, `fetch`, `btoa`, `Buffer`, `TextEncoder`, `DOMParser`, `setTimeout` and others, verified), pointing to the `N/` replacement (`N/https`, `N/encode`, `N/xml`, `N/task`) where there is one",
  example: "side-server.js",
  preset: "recommended",
  sources: [safe(), help("FAQ", "chapter_N3917921")],
} satisfies RuleData;
