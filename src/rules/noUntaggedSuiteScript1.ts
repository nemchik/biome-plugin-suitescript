import { ast, registerDiagnostic } from "@biomejs/runtime/plugin";
import { defineRule } from "../lib/file.ts";
import { FILE_ROOTS } from "../lib/tags.ts";
import { untaggedV1Reference } from "../lib/untagged-suitescript1.ts";

// Tier 1, Oracle's upgrade skill (`netsuite-suitescript-upgrade/SKILL.md`), "Detection
// Algorithm": "2. If no @NApiVersion found: -> Scan for define() or require() wrapper ->
// If absent: Likely SS1.0 -> Scan for nlapi*/nlobj* function calls -> If present:
// CONFIRMED SS1.0", and its "Version Classification": "SS1.0 | Global `nlapi*`/`nlobj*`,
// no `define()`, no `@NScriptType`".
// Tier 3, Oracle's "Transitioning To SuiteScript 2.1" page: support for "SuiteScript 1.0
// ... is expected to be removed in NetSuite 2028.2".
//
// So a file with no `@NApiVersion` tag, no top-level `define()` or `require()` wrapper and
// no ES `import` or `export`, that references an `nlapi*` or `nlobj*` global, is reported
// once, on the first such reference, as a SuiteScript 1.0 script. A file tagged
// `@NApiVersion 1.0` is `noOldApiVersion`'s. `noSuiteScript1Api` reports nothing in a file
// this rule reports (#293): `untaggedV1Reference` decides for both. `require()` counts as
// a wrapper because the skill names it, and `export` because a 1.0 script can't be an ES
// module.
//
// Tier 0, ADR 0013: `warn`, in `recommended`, as `noOldApiVersion` is for
// `@NApiVersion 1.0`, although the skill rates SS1.0 Critical: the code still runs until
// 2028.2. It does not keep a run from failing: Biome's noUndeclaredVariables, an `error`
// that `recommended` and `strict` turn on, reports each use of a bare 1.0 name in the file too.
// The maintainer decided to keep those findings (#305).
export const noUntaggedSuiteScript1 = defineRule({
  query: ast(...FILE_ROOTS),
  run(root) {
    const reference = untaggedV1Reference(root);
    if (!reference) return;
    registerDiagnostic(
      reference,
      "warning",
      `This untagged file uses '${reference.text}' with no define(), require() or import: it is a SuiteScript 1.0 script, removed in NetSuite 2028.2. Upgrade it to SuiteScript 2.1 with Oracle's netsuite-suitescript-upgrade agent skill (https://github.com/oracle/netsuite-suitecloud-sdk/tree/master/packages/agent-skills/netsuite-suitescript-upgrade).`,
    );
  },
});
