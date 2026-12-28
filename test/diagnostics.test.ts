// The Biome run module (scripts/diagnostics.ts) through its interface: the diagnostics
// that tests, `npm run docs` and `npm run compare` read instead of Biome's text.
import assert from "node:assert/strict";
import childProcess from "node:child_process";
import { readFileSync } from "node:fs";
import { syncBuiltinESMExports } from "node:module";
import { type TestContext, test } from "node:test";
import {
  applyFixes,
  type Diagnostic,
  lint,
  sortDiagnostics,
} from "../scripts/diagnostics.ts";
import { levelsOf, severityOf } from "../scripts/rule-runs.ts";
import { messages, rule } from "./helpers.ts";

test("a diagnostic carries its file, position, severity and message", async () => {
  assert.deepEqual(await lint(rule("noModuleExtensions"), "bad.js"), [
    {
      category: "plugin",
      column: 38,
      file: "bad.js",
      line: 1,
      message: "Module name should not include file extension.",
      severity: "warning",
    },
  ]);
});

test("probes are linted beside fixtures, each named by its folder", async () => {
  const found = await lint(rule("requireLogTitle"), [
    "bad.js",
    "probes/log-title-length.js",
  ]);
  assert.deepEqual(
    found.map((d) => d.file),
    ["bad.js", "probes/log-title-length.js"],
  );
});

test("a TypeScript rule's severity is what it reported, even when passed as a variable", async () => {
  // repeatedTag (src/lib/tags.ts) gives `same ? "warning" : "error"`, and the rule passes it on.
  const found = await lint(rule("requireScriptType"), [
    "requireScriptType-second-tag.js",
    "requireScriptType-same-tag.js",
  ]);
  assert.deepEqual(
    found.map((d) => [d.file, d.line, d.severity]),
    [
      ["requireScriptType-second-tag.js", 1, "error"],
      ["requireScriptType-same-tag.js", 1, "warning"],
    ],
  );
  assert.deepEqual(await levelsOf("requireScriptType"), ["error", "warning"]);
  assert.equal(await severityOf("requireScriptType"), "error");
});

test("diagnostics come grouped by fixture in the order given, each by position", async () => {
  // By position, whatever order the rule finds them in and Biome reports them.
  const found = await lint(rule("noDeprecatedMember", "noModuleExtensions"), [
    "noDeprecatedMember.js",
    "bad.js",
  ]);
  assert.deepEqual(
    found.map((d) => `${d.file}:${d.line}`),
    [
      ...[15, 16, 18, 19, 20, 21, 22, 23, 24].map(
        (line) => `noDeprecatedMember.js:${line}`,
      ),
      "bad.js:1",
    ],
  );
});

test("diagnostics sort by fixture, line, column, category and message, whatever Biome's order", () => {
  const d = (
    file: string,
    line: number,
    column: number,
    category: string,
    message: string,
  ): Diagnostic => ({
    category,
    column,
    file,
    line,
    message,
    severity: "warning",
  });
  const sorted = [
    d("b.js", 9, 9, "plugin", "z"),
    d("a.js", 1, 1, "lint/x", "a"),
    d("a.js", 1, 1, "plugin", "a"),
    d("a.js", 1, 1, "plugin", "b"),
    d("a.js", 1, 2, "lint/x", "a"),
    d("a.js", 2, 1, "lint/x", "a"),
  ];
  const shuffled = [3, 5, 0, 2, 4, 1].map((i) => sorted[i] as Diagnostic);
  assert.deepEqual(sortDiagnostics(shuffled, ["b.js", "a.js"]), sorted);
  assert.deepEqual(
    sortDiagnostics(shuffled.toReversed(), ["b.js", "a.js"]),
    sorted,
  );
});

test("Biome's own rules are named by category when plugins are not the only ones reported", async () => {
  const found = await lint([], "native.js", {
    extend: ["recommended"],
    pluginsOnly: false,
  });
  assert.ok(
    found.some(
      (d) =>
        d.category === "lint/security/noGlobalEval" && d.severity === "error",
    ),
  );
});

test("a run that produces no report throws instead of reading as nothing reported", async () => {
  await assert.rejects(
    lint(rule("doesNotExist"), "bad.js"),
    /Biome wrote no report for bad\.js[\s\S]*does not export rule doesNotExist/,
  );
});

test("a run that lints nothing throws instead of returning an empty report", async () => {
  // Biome ignores a .txt path, exits non-zero and still writes valid rdjson with
  // no diagnostics.
  await assert.rejects(
    lint(rule("noModuleExtensions"), "not-linted.txt"),
    /Biome linted nothing in not-linted\.txt[\s\S]*No files were processed/,
  );
});

/** Makes the next `times` spawns fail as they do on a loaded machine; later ones run. */
function failSpawns(t: TestContext, times: number) {
  const { execFile } = childProcess;
  let calls = 0;
  t.mock.method(childProcess, "execFile", (...args: unknown[]) => {
    calls++;
    if (calls > times) return Reflect.apply(execFile, childProcess, args);
    const done = args.at(-1) as (
      error: Error,
      out: string,
      err: string,
    ) => void;
    const error = Object.assign(new Error("spawn EAGAIN"), { code: "EAGAIN" });
    setImmediate(() => done(error, "", ""));
  });
  syncBuiltinESMExports();
  t.after(() => {
    t.mock.restoreAll();
    syncBuiltinESMExports();
  });
  return () => calls;
}

test("a spawn that fails once is retried", async (t) => {
  const calls = failSpawns(t, 1);
  const found = await lint(rule("noModuleExtensions"), "bad.js");
  assert.equal(found.length, 1);
  assert.equal(calls(), 2);
});

test("a spawn that fails twice throws instead of reading as nothing reported", async (t) => {
  const calls = failSpawns(t, 2);
  await assert.rejects(
    lint(rule("noModuleExtensions"), "bad.js"),
    /Biome did not run on bad\.js: spawn EAGAIN/,
  );
  assert.equal(calls(), 2);
});

test("noModuleExtensions' fix changes the dependency list and no other string", async () => {
  assert.equal(
    await applyFixes(
      rule("noModuleExtensions"),
      "noModuleExtensions-factory.js",
      { unsafe: true },
    ),
    readFileSync(
      new URL("fixtures/noModuleExtensions-factory.js", import.meta.url),
      "utf8",
    )
      .replaceAll('"./helper.js"', '"./helper"')
      .replaceAll('"./other.js"', '"./other"'),
  );
});

test("noModuleExtensions' fix changes require()'s own names, not web addresses", async () => {
  const fixture = readFileSync(
    new URL("fixtures/noModuleExtensions-require.js", import.meta.url),
    "utf8",
  );
  assert.equal(
    await applyFixes(
      rule("noModuleExtensions"),
      "noModuleExtensions-require.js",
      { unsafe: true },
    ),
    fixture
      .replace('"./lib.js"', '"./lib"')
      .replace('"./helper.js"', '"./helper"')
      .replace("'../other.js'", "'../other'")
      .replace('"./single.js"', '"./single"')
      .replace('"./provided.js"', '"./provided"'),
  );
});

test("noModuleExtensions' fix leaves import and a project's own require alone", async () => {
  const name = "noModuleExtensions-own.js";
  assert.equal(
    await applyFixes(rule("noModuleExtensions"), name, { unsafe: true }),
    readFileSync(new URL(`fixtures/${name}`, import.meta.url), "utf8"),
  );
});

test("noModuleExtensions reports a built-in module's .js name as an error of its own", async () => {
  const found = await lint(rule("noModuleExtensions"), [
    "noModuleExtensions-built-in.js",
    "noModuleExtensions-built-in-variable.js",
    "noModuleExtensions-built-in-es.ts",
  ]);
  const errors = found.filter((d) => d.severity === "error");
  assert.deepEqual(
    messages(errors).sort(),
    [
      "N/compress",
      "N/config",
      "N/file",
      "N/file", // in a define list held by a variable
      "N/log",
      "N/record",
      "N/ui/serverWidget",
      "N/xml",
    ].map(
      (name) =>
        `Name the built-in module '${name}' without .js: NetSuite may not load '${name}.js', and may give no error.`,
    ),
  );
  // A custom module, and names NetSuite does not have.
  assert.deepEqual(
    messages(found.filter((d) => d.severity === "warning")),
    Array(4).fill("Module name should not include file extension."),
  );
});

test("noModuleExtensions' fix changes a built-in module's name in an import, and is not a safe one", async () => {
  const name = "noModuleExtensions-built-in-es.ts";
  const fixture = readFileSync(
    new URL(`fixtures/${name}`, import.meta.url),
    "utf8",
  );
  assert.equal(await applyFixes(rule("noModuleExtensions"), name), fixture);
  assert.equal(
    await applyFixes(rule("noModuleExtensions"), name, { unsafe: true }),
    fixture
      .replace('"N/record.js"', '"N/record"')
      .replace('"N/log.js"', '"N/log"')
      .replace('"N/config.js"', '"N/config"'),
  );
});

test("noModuleExtensions' fix is not a safe one: a require() elsewhere may use the name", async () => {
  const name = "noModuleExtensions-require.js";
  assert.equal(
    await applyFixes(rule("noModuleExtensions"), name),
    readFileSync(new URL(`fixtures/${name}`, import.meta.url), "utf8"),
  );
});
