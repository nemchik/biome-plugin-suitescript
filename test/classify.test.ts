// What a file is (src/lib/classify.ts), seen through the rules that read it: each
// fixture is one the rules once disagreed on, or still do.
import { test } from "node:test";
import { lint } from "../scripts/diagnostics.ts";
import { assertNotReports, assertReports, rule } from "./helpers.ts";

const CLASSIFIED = rule(
  "noApiCallInDefine",
  "noModuleScopeApiCalls",
  "noModernSyntaxInSuiteScript20",
  "noOldApiVersion",
  "noServerConsole",
  "requireApiVersion",
  "requireScriptType",
);

test("a file whose first define returns no entry point is a library, whatever a later define returns", () => {
  const out = lint(CLASSIFIED, "classification-later-define-script.js");
  assertReports(out, /lists this library as a dependency/, "error");
  assertReports(out, /@NApiVersion 2\.0 on a library/, "warning");
  assertReports(out, /but this library is tagged @NApiVersion 2\.0/, "error");
  assertNotReports(out, /Missing @NScriptType/);
});

test("a first define that is not a top-level statement still makes the file a script", () => {
  const out = lint(CLASSIFIED, "classification-nested-define.js");
  assertReports(out, /Missing @NScriptType tag; .* imply Suitelet/, "error");
  assertReports(out, /Missing @NApiVersion 2\.1 tag/, "error");
  assertReports(out, /search\.lookupFields\(\) costs governance units/);
  assertNotReports(out, /lists this library as a dependency/);
});

// Still divergent, kept as it was until the maintainer decides: the file's implied
// type reads the ES module's exports first, while noApiCallInDefine reads what the
// define returns.
test("an ES module that also calls define: the ES exports imply a script, the define is a library", () => {
  const out = lint(CLASSIFIED, "classification-es-and-define.js");
  assertReports(out, /Missing @NScriptType tag; .* imply Suitelet/, "error");
  assertReports(out, /record\.create\(\) .* lists this library/, "error");
});

// Still divergent, kept as it was until the maintainer decides: the script side reads
// any ES module's exports; the tag rules count an ES module only when it imports N/.
test("an untagged ES module without an N/ import has a script side but no implied type", () => {
  const without = lint(CLASSIFIED, "classification-es-no-netsuite-import.js");
  assertReports(without, /console is not defined in server scripts/, "error");
  assertNotReports(without, /Missing @NScriptType|Missing @NApiVersion/);
  const withImport = lint(CLASSIFIED, "classification-es-netsuite-import.js");
  assertReports(withImport, /console is not defined in server scripts/);
  assertReports(withImport, /Missing @NScriptType tag; .* ScheduledScript/);
});
