import { type RuleData, safe } from "../sources.ts";

export default {
  cases: [
    ["noServerConsole.js", 7],
    ["noServerConsole-client.js", 0],
    ["noServerConsole-library.js", 0],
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
    "`console` is not defined in server scripts, so every `console.*` call throws (verified); use `log.*` (`console` is for client scripts, so Biome's native `noConsole`, which cannot tell them apart, does not fit alongside this rule)",
  preset: "recommended",
  sources: [safe("SAFE guide", "quick-reference.md")],
} satisfies RuleData;
