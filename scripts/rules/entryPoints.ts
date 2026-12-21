import { acdvs, btonasse, help, type RuleData, upgrade } from "../sources.ts";

export default {
  cases: [
    ["esm-export-default.ts", 0],
    ["esm-good.ts", 0],
    ["esm-misnamed-export.js", 0],
    ["esm-misnamed-export.ts", 0],
    ["esm-no-exports.js", 0],
    ["esm-reexport-entry.ts", 0],
    ["esm-reexport-star.ts", 0],
    ["esm-tagged-exports-run.ts", 0],
    ["entry-points-module-exports.js", 0],
    // NetSuite ignores what a later define returns; noMultipleDefine reports it.
    ["minimal-second-define.js", 0],
    ["entry-recalc.js", 1],
    ["entry-recalc-library.js", 0],
    ["tags-bad.js", 0],
    ["requireEntryPoint-client.js", 0],
    ["requireEntryPoint-event-subscriber.js", 1],
    ["tags-ok.js", 0],
    ["factory-callback.js", 0],
    ["declared-mismatch.js", 0],
    ["declared-mr-missing.js", 1],
    ["declared-invalid.js", 0],
    ["declared-es.ts", 0],
    ["entry-points-exports.js", 0],
    // The classification matrix: tagged and untagged; AMD at top level, in the first
    // and a later define; ES modules with and without an N/ import; .js and .cjs.
    ["matrix-es-and-define.js", 0],
    ["matrix-tagged-client-es.js", 0],
    ["matrix-tagged-client-es-netsuite.js", 0],
    ["matrix-tagged-client-no-define.cjs", 0],
    ["matrix-tagged-client.cjs", 0],
    ["matrix-tagged-server-amd.js", 0],
    ["matrix-tagged-server-es.js", 0],
    ["matrix-untagged-amd.js", 0],
    ["matrix-untagged-client-es.js", 0],
    ["matrix-untagged-client-es-netsuite.js", 0],
    ["matrix-untagged.cjs", 0],
  ],
  description:
    "Returned entry points must belong to the declared `@NScriptType` (or, without one, to a single inferred type), include its required ones and not use a 1.0 name (`recalc`, never called: verified). A `define` script that returns none of its declared type's entry points is `requireEntryPoint`'s, for the types where NetSuite is verified to refuse it",
  example: "mr-missing.js",
  preset: "recommended",
  sources: [
    upgrade("upgrade skill", "references/script-type-changes.md"),
    help("entry point validation", "chapter_4527904430"),
    help("validation errors", "section_4503568059"),
    acdvs("entry-points"),
    btonasse("entry-points"),
  ],
  verifications: [
    "client-recalc-entry-point",
    "client-recalc-not-called",
    "unrunnable-entry-scripts",
  ],
} satisfies RuleData;
