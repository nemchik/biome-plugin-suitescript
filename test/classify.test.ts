// What a file is (src/lib/classify.ts), seen through the rules that read it: each
// fixture is one the rules once disagreed on.
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { FIXTURES, lint } from "../scripts/diagnostics.ts";
import { assertNotReports, assertReports, rule, STRICT } from "./helpers.ts";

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

/** Each rule that asks whether the file is SuiteScript, with a message only it gives. */
const ASKS = {
  noBlockedResponseHeader: /cannot set the server header/,
  noConflictingClientScriptProps: /Set either clientScriptFileId/,
  noErrorInstanceof: /not instances of Error/,
  noFindLineGreaterThanZero: /returns 0 for the first line/,
  noMissingModules: /'log' is used/,
  noModuleExtensions: /should not include file extension/,
  noOneBasedSublistLoop: /Sublist lines start at 0/,
  preferLibraryApiVersion: /This library has no @NApiVersion/,
  requireCustpagePrefix: /must start with 'custpage'/,
  requireEachReturn: /each\(\) callback must return true/,
};

/** The fixtures that show which files are SuiteScript, those that are not named `not-`. */
const PREFIX = "matrix-suitescript-";
const SHAPES = FIXTURES.filter(
  (name) => name.startsWith(PREFIX) && !name.includes("all-rules"),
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

  test("an untagged ES module is read by its exports when it imports N/, and not otherwise", async () => {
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

  test("a file is SuiteScript or not as a whole: by its tags, its define and what it loads", async () => {
    assert.ok(SHAPES.length > 0);
    const rules = rule("noErrorInstanceof", "requireCustpagePrefix");
    const found = await lint(rules, SHAPES);
    const wrong = SHAPES.filter((fixture) => {
      const expected = fixture.startsWith(`${PREFIX}not-`) ? 0 : 2;
      return found.filter((d) => d.file === fixture).length !== expected;
    });
    assert.deepEqual(wrong, []);
  });

  test("every rule that asks gives the file's answer", async () => {
    const rules = rule(...Object.keys(ASKS));
    const yes = await lint(rules, `${PREFIX}all-rules.js`);
    for (const message of Object.values(ASKS)) assertReports(yes, message);
    const no = await lint(rules, `${PREFIX}not-all-rules.js`);
    assert.deepEqual(no, []);
  });

  test("an untagged define that is no statement of the file, with no N/ module, is not SuiteScript", async () => {
    const rules = STRICT;
    for (const name of ["nested-define", "assigned-define"])
      assert.deepEqual(await lint(rules, `${PREFIX}not-${name}.js`), []);
    // An entry point it returns still implies the script type (`impliedTypes`).
    const entry = await lint(rules, `${PREFIX}not-nested-define-entry.js`);
    assertReports(entry, /Missing @NScriptType tag; .* imply UserEventScript/);
    assertReports(entry, /Missing @NApiVersion 2\.1 tag/);
    assert.equal(entry.length, 2, JSON.stringify(entry));
  });

  test("a file that calls require and no define is SuiteScript but no library", async () => {
    const rules = rule("preferLibraryApiVersion", "requireDefine");
    const list = await lint(rules, `${PREFIX}require-list.js`);
    assert.equal(list.length, 1, JSON.stringify(list));
    assertNotReports(list, ASKS.preferLibraryApiVersion);
    assert.deepEqual(await lint(rules, `${PREFIX}require-name.js`), []);
  });

  test("the exports of an ES module that is SuiteScript only by its tag are entry points", async () => {
    const out = await lint(CLASSIFIED, `${PREFIX}tag-only-es.js`);
    assertReports(out, /Missing @NScriptType tag; .* imply UserEventScript/);
  });
});
