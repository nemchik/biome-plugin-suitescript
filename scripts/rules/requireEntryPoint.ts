import { acdvs, btonasse, help, type RuleData, upgrade } from "../sources.ts";

export default {
  cases: [
    ["entry-points-module-exports.js", 0],
    ["minimal-second-define.js", 0],
    ["tags-bad.js", 1],
    ["declared-mismatch.js", 1],
    ["requireEntryPoint-client.js", 1],
    ["requireEntryPoint-restlet.js", 1],
    ["requireEntryPoint-event-subscriber.js", 0],
    ["requireEntryPoint-computed.js", 0],
    ["requireEntryPoint-assigned.js", 0],
    ["requireEntryPoint-object-assign.js", 0],
    ["requireEntryPoint-returned-library.js", 0],
    ["requireEntryPoint-mutated.js", 0],
    ["requireEntryPoint-mutated-wrong.js", 1],
    ["declared-mr-missing.js", 0],
    ["entry-recalc.js", 0],
    ["declared-es.ts", 0],
    ["declared-invalid.js", 0],
    ["tags-ok.js", 0],
    ["factory-callback.js", 0],
    ["lib.ts", 0],
    ["entry-points-exports.js", 0],
  ],
  description:
    "A client or server script with `@NScriptType` returns at least one entry point of that type from its first `define` (NetSuite refuses the script record otherwise: verified for a client script and a Suitelet, and by ADR 0016 for every server script type). EventSubscriber, custom record action, SPA server and plug-in scripts are not checked: their entry point names, or NetSuite's check of them, are unverified",
  preset: "minimal",
  sources: [
    upgrade("upgrade skill", "references/script-type-changes.md"),
    help("entry point validation", "chapter_4527904430"),
    help("validation errors", "section_4503568059"),
    acdvs("entry-points"),
    btonasse("entry-points"),
  ],
  splitFrom: "entryPoints",
  tierZero: ["0016-minimal-reports-only-verified-unrunnable-files"],
  verifications: [
    "client-recalc-entry-point",
    "nscripttype-value-case",
    "unrunnable-entry-scripts",
  ],
} satisfies RuleData;
