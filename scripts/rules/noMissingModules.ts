import {
  help,
  learning,
  type RuleData,
  safe,
  typings,
  upgrade,
} from "../sources.ts";

export default {
  cases: [
    ["noMissingModules.js", 3],
    ["noMissingModules-client.js", 1],
    ["noMissingModules-web-crypto.js", 0],
    ["noMissingModules-library.js", 1],
    ["noMissingModules-destructured-assignment.js", 1],
    ["noMissingModules-destructured-parameter.js", 2],
    ["noMissingModules-computed.js", 3],
    ["noMissingModules-shadowed.js", 0],
    ["noMissingModules-other-name.js", 1],
    ["noMissingModules-later-define.js", 1],
    ["noMissingModules-typeof.js", 0],
    ["noMissingModules-guarded.js", 2],
    ["noMissingModules-outside-define.js", 2],
    ["noMissingModules-imports.ts", 0],
    ["noMissingModules-type-imports.ts", 2],
    ["noMissingModules-default-and-type.ts", 0],
    ["noMissingModules-no-module.js", 0],
    // Native noUndeclaredVariables reports every other module's name.
    ["noMissingModules-forgotten.js", 0],
    ["r-log.js", 1],
    ["r-util.js", 1],
    ["r-util-module.js", 0],
    ["r-util-library.js", 0],
    // A tagged ES module with no N/ import is SuiteScript.
    ["matrix-tagged-es-module-scope.js", 2],
    // Top-level code next to the define NetSuite uses is SuiteScript, as the whole file is.
    ["matrix-es-define-top-level.js", 2],
    ["matrix-split-calls-client.js", 1],
    ["matrix-split-after-dot.js", 1],
  ],
  description:
    "Load `N/crypto`, `N/log` and `N/util` where they are used: `crypto` fails without its module (error), `log` and `util` are globals (warn)",
  details:
    "Each module is reported once per file, at its first use. A missing `N/crypto` is an `error`, a missing `N/log` or `N/util` a `warn`.\n\n`log` and `util` work without their modules (verified). [ADR 0019](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/adr/0019-preference-rules-say-why-they-exist.md) says why the rule asks for `N/log` and `N/util` anyway. Biome's `noUndeclaredVariables` reports every other module name that nothing declares.\n\nThat a server script has no `crypto` global is verified in a RESTlet and a Suitelet. That a client script cannot load `N/crypto` is Oracle's (its \"Supported Script Types\" table) and unverified.",
  example: "noMissingModules-library.js",
  preset: "recommended",
  sources: [
    upgrade(),
    safe(),
    learning(),
    typings("crypto"),
    help("log object", "section_4387812838"),
    help("util Object", "section_4387813290"),
  ],
  tierZero: ["0019-preference-rules-say-why-they-exist"],
  verifications: [
    "globals-log-util",
    "globals-log-util-suitelet",
    "globals-log-util-mapreduce",
    "globals-log-util-scheduled",
    "globals-log-util-userevent",
    "globals-log-util-entry-points",
    "client-globals-and-record-id",
    "server-globals-browser-node",
    "server-globals-browser-node-suitelet",
  ],
} satisfies RuleData;
