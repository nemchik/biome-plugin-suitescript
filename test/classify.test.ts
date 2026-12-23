// What a file is (src/lib/classify.ts), seen through the rules that read it: each
// fixture is one the rules once disagreed on.
import { describe, test } from "node:test";
import { lint } from "../scripts/diagnostics.ts";
import { assertNotReports, assertReports, rule } from "./helpers.ts";

const CLASSIFIED = rule(
  "noInvalidEntryPoints",
  "noRefusedModuleScopeCalls",
  "noUnavailableServerGlobals",
  "noModuleScopeApiCalls",
  "noModernSyntaxInSuiteScript20",
  "noOldApiVersion",
  "requireApiVersion",
  "requireScriptType",
);

// Every test at once: lint() bounds how many Biome processes run.
describe("concurrent", { concurrency: true }, () => {
  test("a file whose first define returns no entry point is a library, whatever a later define returns", async () => {
    const out = await lint(CLASSIFIED, "classification-later-define-script.js");
    assertReports(out, /lists this library as a dependency/, "error");
    assertReports(out, /@NApiVersion 2\.0 on a library/, "warning");
    assertReports(
      out,
      /This library is tagged @NApiVersion 2\.0 but has/,
      "error",
    );
    assertNotReports(out, /Missing @NScriptType/);
    // Code in the later define has no script side: the file is a library.
    assertNotReports(out, /in server scripts/);
  });

  test("only the first define's entry points are checked", async () => {
    const out = await lint(
      CLASSIFIED,
      "classification-later-define-entry-points.js",
    );
    assertNotReports(out, /does not support|single script type/);
  });

  test("a first define that is not a top-level statement still makes the file a script", async () => {
    const out = await lint(CLASSIFIED, "classification-nested-define.js");
    assertReports(out, /Missing @NScriptType tag; .* imply Suitelet/, "error");
    assertReports(out, /Missing @NApiVersion 2\.1 tag/, "error");
    assertReports(out, /search\.lookupFields\(\) costs governance units/);
    assertNotReports(out, /lists this library as a dependency/);
  });

  test("a factory given by name makes the file a script, and its code has the script's side", async () => {
    const out = await lint(CLASSIFIED, "named-factory-untagged.js");
    assertReports(out, /Missing @NScriptType tag; .* imply Suitelet/, "error");
    assertReports(out, /Missing @NApiVersion 2\.1 tag/, "error");
    assertReports(out, /'window' does not exist in server scripts/);
    // Outside the factory, so on no known side.
    assertNotReports(out, /'document' does not exist/);
  });

  test("only the first define is read, even when its returned names cannot be read", async () => {
    const out = await lint(
      CLASSIFIED,
      "classification-unreadable-first-define.js",
    );
    assertNotReports(out, /Missing @NScriptType|Missing @NApiVersion/);
  });

  test("an ES module that also calls define is read by its first define: a library", async () => {
    const out = await lint(CLASSIFIED, "classification-es-and-define.js");
    assertNotReports(out, /Missing @NScriptType/);
    assertReports(out, /record\.create\(\) .* lists this library/, "error");
  });

  test("an untagged ES module is SuiteScript only when it imports N/", async () => {
    const without = await lint(
      CLASSIFIED,
      "classification-es-no-netsuite-import.js",
    );
    assertNotReports(
      without,
      /in server scripts|Missing @NScriptType|Missing @NApiVersion/,
    );
    const withImport = await lint(
      CLASSIFIED,
      "classification-es-netsuite-import.js",
    );
    assertReports(withImport, /'console' does not exist in server scripts/);
    assertReports(withImport, /'window' does not exist in server scripts/);
    assertReports(withImport, /Missing @NScriptType tag; .* ScheduledScript/);
  });

  test("a function outside the first define is not an entry point, even in a tagged script", async () => {
    const rules = rule(
      "noCommentOnlyEntryPoints",
      "requireClientValidateReturn",
    );
    for (const fixture of [
      "classification-top-level-functions.js",
      "classification-later-define-functions.js",
    ]) {
      assertNotReports(
        await lint(rules, fixture),
        /validateField|fieldChanged/,
      );
    }
  });
});
