import { ast, registerDiagnostic } from "@biomejs/runtime/plugin";
import { classify } from "../lib/classify.ts";
import { defineRule } from "../lib/file.ts";
import { FILE_ROOTS, fileComments, findTag } from "../lib/tags.ts";

// Tier 1, Oracle's upgrade skill (`netsuite-suitescript-upgrade/SKILL.md`), validation
// check #20: "@NApiVersion 2.0 or 2.x | Target version is not SS2.1 | Critical", and its
// detection algorithm: `@NApiVersion` "1.0": "CONFIRMED SS1.0"; "2.0" or "2.x": "upgrade
// to SS2.1 is required".
// Tier 3, Oracle's "Transitioning To SuiteScript 2.1" page: support for "SuiteScript 1.0,
// SuiteScript 2.0, and scripts annotated with @NApiVersion 2.0 or @NApiVersion 2.x, is
// expected to be removed in NetSuite 2028.2"; in 2028.1 "SuiteScript 2.0/2.x scripts run
// as SuiteScript 2.1 by default", and in 2028.2 "All new and existing scripts must use
// SuiteScript 2.1."
//
// Tier 0, ADR 0013: `warn`, in `recommended`, although the skill says Critical, because
// the code still runs until 2028.2, and a legacy project sees every file left to upgrade
// without failing CI. It becomes `error` when NetSuite removes those versions. `2.X` counts as `2.x` (Oracle's
// "Entry Point Script Validation Error Reference": "2.x and 2.X are equivalent").
//
// The transitioning page also says "If a feature or product area still requires an
// older SuiteScript version, follow the version requirements documented for that
// feature". Some still do: Oracle's "Available Core Plug-ins" table lists the Financial
// Institution Connectivity, Bank Connectivity, Financial Institution Parser and Bank
// Statement Parser plug-ins as SuiteScript 2.0 only (and Custom GL Lines and Email Capture
// as 1.0 only, C-033), and Scriptable Cart says "SuiteScript 2.1 client scripts are not
// currently supported". The rule still reports those files: Tier 0, ADR 0004 assumes 2.1 only,
// a tag can't tell a Scriptable Cart client script from any other, and it is a `warn`.
// SuiteTax gets no exemption: Oracle's SuiteScript 2.1 page (chapter_156042690639, now
// replaced by part_4563537633) said "SuiteTax does not support SuiteScript 2.1" through
// its 2026-07-10 revision and dropped the note by 2026-09-22, and the current "Supported
// Record Macros" (section_1516982642) and transaction macro (chapter_N3191224) pages list
// the SuiteTax `calculateTax` and `getSummaryTaxTotals` macros as SuiteScript 2.1 record
// actions for client and server scripts.
//
// A library module (no `@NScriptType`, no implied script type) tagged 2.0 or 2.x gets
// its own message: its tag does not choose its engine, the entry script that loads it
// does, so the tag says the code was written for 2.0, which fails under any 2.0 entry
// script (verified 2026.2: docs/verification/results/apiversion-tag-in-library-body.md).
// An entry script keeps the message about its own tag, which sets its script record's
// API version (docs/verification/results/script-record-api-version.md).
const OLD = new Set(["1.0", "2.0", "2.x"]);

export const noOldApiVersion = defineRule({
  query: ast(...FILE_ROOTS),
  run(root) {
    const comments = fileComments(root);
    const tag = findTag(comments, "NApiVersion");
    if (!tag?.value || !OLD.has(tag.value.toLowerCase())) return;
    if (tag.value !== "1.0" && classify(root).library) {
      registerDiagnostic(
        tag.comment,
        "warning",
        `@NApiVersion ${tag.value} on a library does not choose its engine: the entry script that loads it does, and this module's code fails under any 2.0 entry script, which NetSuite removes in 2028.2. Tag it 2.1.`,
      );
      return;
    }
    registerDiagnostic(
      tag.comment,
      "warning",
      `@NApiVersion ${tag.value} is removed in NetSuite 2028.2; upgrade the script to SuiteScript 2.1 with Oracle's netsuite-suitescript-upgrade agent skill (https://github.com/oracle/netsuite-suitecloud-sdk/tree/master/packages/agent-skills/netsuite-suitescript-upgrade).`,
    );
  },
});
