import { ast, defineRule, registerDiagnostic } from "@biomejs/runtime/plugin";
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
const OLD = new Set(["1.0", "2.0", "2.x"]);

export const noOldApiVersion = defineRule({
  query: ast(...FILE_ROOTS),
  run(root) {
    const tag = findTag(fileComments(root), "NApiVersion");
    if (!tag?.value || !OLD.has(tag.value.toLowerCase())) return;
    registerDiagnostic(
      tag.comment,
      "warning",
      `@NApiVersion ${tag.value} is removed in NetSuite 2028.2; upgrade the script to SuiteScript 2.1 with Oracle's netsuite-suitescript-upgrade agent skill (https://github.com/oracle/netsuite-suitecloud-sdk/tree/master/packages/agent-skills/netsuite-suitescript-upgrade).`,
    );
  },
});
