// The Biome run module (scripts/diagnostics.ts) through its interface: what tests,
// `npm run docs` and `npm run readme` read instead of Biome's text.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  applySafeFixes,
  type Diagnostic,
  lint,
  sortDiagnostics,
} from "../scripts/diagnostics.ts";
import { levelsOf, severityOf } from "../scripts/rule-runs.ts";
import { rule } from "./helpers.ts";

test("a GritQL rule's diagnostic carries its file, position, severity and message", () => {
  assert.deepEqual(lint(rule("noModuleExtensions"), "bad.js"), [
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

test("a TypeScript rule's severity is what it reported, even when passed as a variable", () => {
  // repeatedTag (src/lib/tags.ts) gives `same ? "warning" : "error"`, and the rule passes it on.
  const found = lint(rule("requireScriptType"), [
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
  assert.deepEqual(levelsOf("requireScriptType"), ["error", "warning"]);
  assert.equal(severityOf("requireScriptType"), "error");
});

test("diagnostics come grouped by fixture in the order given, each by position", () => {
  // By position, whatever order the rule finds them in and Biome reports them.
  const found = lint(rule("noDeprecatedMember", "noModuleExtensions"), [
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

test("Biome's own rules are named by category when plugins are not the only ones reported", () => {
  const found = lint([], "native.js", {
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

test("a run that produces no report throws instead of reading as nothing reported", () => {
  assert.throws(
    () => lint(rule("doesNotExist"), "bad.js"),
    /Biome wrote no report for bad\.js[\s\S]*does not export rule doesNotExist/,
  );
});

test("a run that lints nothing throws instead of returning an empty report", () => {
  // Biome ignores a .txt path, exits non-zero and still writes valid rdjson with
  // no diagnostics.
  assert.throws(
    () => lint(rule("noModuleExtensions"), "not-linted.txt"),
    /Biome linted nothing in not-linted\.txt[\s\S]*No files were processed/,
  );
});

test("noModuleExtensions' safe fix changes the dependency list and no other string", () => {
  assert.equal(
    applySafeFixes(rule("noModuleExtensions"), "noModuleExtensions-factory.js"),
    readFileSync(
      new URL("fixtures/noModuleExtensions-factory.js", import.meta.url),
      "utf8",
    )
      .replaceAll('"./helper.js"', '"./helper"')
      .replaceAll('"./other.js"', '"./other"'),
  );
});
