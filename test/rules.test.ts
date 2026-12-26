import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { lint } from "../scripts/diagnostics.ts";
import { MODULES } from "../src/lib/modules.ts";
import {
  assertNotReports,
  assertReports,
  matching,
  messages,
  rule,
  STRICT,
} from "./helpers.ts";

/** The module names that are also globals, which noMissingModules covers. */
const GLOBALS = ["crypto", "log", "util"];

// Every test at once: lint() bounds how many Biome processes run.
describe("concurrent", { concurrency: true }, () => {
  test("AMD problems are reported", async () => {
    const out = await lint(STRICT, "bad.js");
    for (const msg of [
      "No AMD module name",
      "NetSuite has no module 'N/bogus'",
      "should not include file extension",
      "Excess module name",
      "Identifier for N/record should be 'record'",
      "A log title is required",
      "Pass details to 'log.debug', not only a title",
    ]) {
      assertReports(out, new RegExp(msg));
    }
  });

  test("ES import/export problems are reported", async () => {
    const out = await lint(STRICT, "es.ts");
    for (const msg of [
      "Identifier for N/record should be 'record'",
      "Pass details to 'log.debug', not only a title",
      "Invalid NetSuite module 'N/bogus'",
      "do not belong to a single script type",
    ]) {
      assertReports(out, new RegExp(msg));
    }
  });

  test("rules drawn from Oracle's agent skills report what they should", async () => {
    const out = await lint(STRICT, "skills-bad.js");
    for (const msg of [
      "Build SuiteQL with \\? placeholders",
      "record.load\\(\\) costs governance units",
      "record.load\\(\\) inside a loop",
    ]) {
      assertReports(out, new RegExp(msg));
    }
    assert.equal(
      matching(out, /Build SuiteQL/).length,
      2,
      "concatenation and template literal are both flagged",
    );
    assert.equal(
      matching(out, /inside a loop/).length,
      2,
      "for-of and forEach are both flagged",
    );
  });

  test("compliant skills code is not flagged", async () => {
    assert.equal((await lint(STRICT, "skills-good.js")).length, 0);
  });

  test("noMissingModules reports each module once per file, at its first use, crypto as an error", async () => {
    const found = await lint(rule("noMissingModules"), "noMissingModules.js");
    assert.deepEqual(
      found.map((d) => [d.line, d.severity, d.message]),
      [
        [9, "warning", "'log' is used but N/log is not loaded."],
        [10, "error", "'crypto' is used but N/crypto is not loaded."],
        [11, "warning", "'util' is used but N/util is not loaded."],
      ],
    );
  });

  test("noMissingModules tells a client script that N/crypto is server-only", async () => {
    const found = await lint(
      rule("noMissingModules"),
      "noMissingModules-client.js",
    );
    assert.deepEqual(messages(found, "error"), [
      "'crypto' is used as N/crypto, which is server-only: a client script cannot load it. Do this in a server script.",
    ]);
    assert.equal(found[0]?.line, 10, "not the crypto.randomUUID() above it");
  });

  test("noMissingModules says when N/crypto is loaded, but under another name or out of reach", async () => {
    for (const fixture of [
      "noMissingModules-other-name.js",
      "noMissingModules-later-define.js",
    ]) {
      assert.deepEqual(
        messages(await lint(rule("noMissingModules"), fixture), "error"),
        ["'crypto' is used but N/crypto is not loaded under that name here."],
      );
    }
  });

  test("the recommended config reports every forgotten module exactly once", async () => {
    const recommended = (fixture: string) =>
      lint([], fixture, { extend: ["recommended"], pluginsOnly: false });
    const names = [
      ...new Set(Object.values(MODULES).filter((n) => !GLOBALS.includes(n))),
    ];
    const forgotten = await recommended("noMissingModules-forgotten.js");
    for (const name of names) {
      const found = matching(
        forgotten,
        new RegExp(`(^|\\W)${name} variable is undeclared`),
      );
      assert.equal(found.length, 1, `${name}: ${messages(found)}`);
      assert.equal(
        forgotten.filter((d) => d.line === found[0]?.line).length,
        1,
        `${name}'s line has one finding`,
      );
    }
    assert.equal(forgotten.length, names.length);
    // The three names Biome takes for globals are this plugin's.
    const globals = await recommended("noMissingModules.js");
    for (const name of GLOBALS) {
      assert.equal(
        matching(globals, new RegExp(`'${name}' is used but`)).length,
        1,
      );
    }
    assert.deepEqual(
      globals.filter((d) => d.category.endsWith("noUndeclaredVariables")),
      [],
    );
  });

  test("modules are checked against the inferred script side", async () => {
    const client = await lint(STRICT, "side-client.js");
    assertReports(client, /N\/file is only available in server scripts/);
    assertNotReports(client, /N\/currentRecord is only/);
    const server = await lint(STRICT, "side-server.js");
    assertReports(
      server,
      /N\/currentRecord is only supported in client scripts/,
    );
    assertReports(server, /N\/ui\/dialog is only supported in client scripts/);
    assertNotReports(server, /N\/record is only/);
  });

  test("a declared @NScriptType decides the modules and entry points (moved from the CLI test)", async () => {
    const side = await lint(rule("noWrongScriptTypeModules"), "tags-side.js");
    assertReports(side, /N\/file is only available in server scripts/);
    assertNotReports(side, /N\/currentRecord is only/);
    const tool = await lint(
      rule("noUnsupportedModuleInCustomTool"),
      "tags-tool.js",
    );
    assertReports(tool, /N\/llm is not supported in custom tool scripts/);
    assertReports(tool, /N\/sftp is not supported in custom tool scripts/);
    assertNotReports(tool, /N\/(?:https?|record) is not supported/);
    assertReports(
      await lint(rule("requireEntryPoint"), "tags-bad.js"),
      /@NScriptType UserEventScript returns no UserEventScript entry point/,
    );
    assertReports(
      await lint(rule("noInvalidEntryPoints"), "declared-mr-missing.js"),
      /MapReduceScript requires entry point getInputData/,
    );
  });

  test("minimal reports N/llm and N/sftp in a custom tool's define, not N/http or N/https", async () => {
    const minimal = ["biome-plugin-suitescript/presets/minimal"];
    const found = await lint(minimal, [
      "noUnsupportedModuleInCustomTool.js",
      "noUnsupportedModuleInCustomTool-require.js",
      "noUnsupportedModuleInCustomTool-supported.js",
    ]);
    assert.deepEqual(
      found.map((d) => [d.file, d.message.split(" ")[0]]).sort(),
      [
        ["noUnsupportedModuleInCustomTool.js", "N/llm"],
        ["noUnsupportedModuleInCustomTool.js", "N/sftp"],
      ],
    );
  });

  test("browser globals are flagged in server scripts only when unbound", async () => {
    const out = await lint(STRICT, "side-server.js");
    assertReports(out, /'document' does not exist in server scripts/);
    assertNotReports(out, /'window' does not exist/);
  });

  test("beforeSubmit reload of the saved record and empty entry points", async () => {
    const out = await lint(STRICT, "ue.js");
    assertReports(out, /not allowed in beforeSubmit/);
    assert.equal(matching(out, /not allowed in beforeSubmit/).length, 1);
    assertReports(out, /Entry point 'afterSubmit' is empty/);
  });

  test("getInputData returning search results is flagged", async () => {
    const out = await lint(STRICT, "mr-search.js");
    assert.equal(
      matching(out, /Return the search object from getInputData/).length,
      1,
      "only the getInputData return, not the unrelated arrow",
    );
  });

  test("noHardcodedSecrets is opt-in and flags only secret-like literals", async () => {
    const out = await lint(
      ["biome-plugin-suitescript/noHardcodedSecrets"],
      "secrets.js",
    );
    assert.equal(matching(out, /Do not hard-code/).length, 3);
    for (const name of ["password", "apiKey", "clientSecret"])
      assertReports(out, new RegExp(`Do not hard-code '${name}'`));
    assert.equal(
      (await lint(STRICT, "secrets.js")).length,
      0,
      "no preset enables it",
    );
  });

  test("rules from the script type and module pages report what they should", async () => {
    const out = await lint(STRICT, "pages-bad.js");
    // A Suitelet gets no `context.form`: only the scripts of an existing page do.
    assertNotReports(out, /must start with 'custpage'/);
    assertReports(out, /N\/https does not allow http:\/\/ URLs/);
    assert.equal(matching(out, /Header names must not contain/).length, 1);
    assert.equal(
      matching(out, /cannot set both fieldId and formula/).length,
      1,
    );
    const client = await lint(STRICT, "client-validate.js");
    assertReports(client, /'saveRecord' must return true or false/);
    assertNotReports(client, /'validateField' must return/);
    // noClientLog is in no preset.
    assertNotReports(client, /is ignored in client scripts/);
    assertReports(
      await lint(rule("noClientLog"), "client-validate.js"),
      /log\.debug\(\) is ignored in client scripts/,
    );
    assertReports(
      await lint(STRICT, "bundle.js"),
      /Custom modules are not supported in bundle installation scripts/,
    );
  });

  test("an async saveRecord or validate entry point is reported", async () => {
    // docs/verification/results/client-validate-async.md: a promise from any of them
    // is not awaited and counts as true, as with saveRecord.
    const out = await lint(
      rule("requireClientValidateReturn"),
      "client-async-save.js",
    );
    assertReports(out, /'saveRecord' cannot be async/);
    assertReports(out, /'validateField' cannot be async/);
    assertReports(out, /'validateLine' cannot be async/);
    assert.equal(out.length, 3);
  });

  test("script type is inferred and required entry points are checked", async () => {
    assert.equal((await lint(STRICT, "mr-valid.js")).length, 0);
    assertReports(
      await lint(STRICT, "mr-missing.js"),
      /MapReduceScript requires entry point map or reduce/,
    );
    assertReports(
      await lint(STRICT, "mr-mixed.js"),
      /map, onRequest do not belong to a single script type/,
    );
  });

  test("libraries are never flagged", async () => {
    assert.equal((await lint(STRICT, "lib.ts")).length, 0);
  });

  test("N/types is a known module that NetSuite cannot load", async () => {
    const out = await lint(STRICT, "types-module.js");
    assertNotReports(out, /Invalid NetSuite module/);
    assertReports(out, /N\/types exists only in the type definitions/);
  });

  test("minimal preset is quiet on good.js", async () => {
    assert.equal(
      (await lint(["biome-plugin-suitescript/presets/minimal"], "good.js"))
        .length,
      0,
    );
  });
});
