// No rule may fail on a long or deeply nested expression. Biome's plugin runtime refuses more
// than 512 nested calls (RuntimeLimitError) and reports that as an error in the user's file, so
// code that calls itself for each level of an expression breaks there. The files are generated
// here, each expression standing where rules read one.
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { lintProject } from "../scripts/diagnostics.ts";
import { RULES } from "../scripts/rule-sources.ts";
import { matching, messages, rule } from "./helpers.ts";

const each = (count: number, part: (i: number) => string, separator = "") =>
  Array.from({ length: count }, (_, i) => part(i)).join(separator);

const nested = (depth: number, open: string, inner: string, close: string) =>
  open.repeat(depth) + inner + close.repeat(depth);

// The long ones have more than 512 levels: a chained call and an `else if` are two each. The
// nested ones are as deep as a real file may be, but for the last. Biome's parser itself refuses more than 3,072
// levels ("Syntax nesting exceeds maximum depth"), so no file has more.
const SHAPES: [name: string, expression: string][] = [
  [
    "600 parts joined with +",
    each(600, (i) => (i % 5 === 4 ? `name${i % 7}` : `"part ${i} "`), " +\n"),
  ],
  [
    "260 chained calls",
    `start()${each(130, (i) => `\n.then((r) => r.next(${i}))\n.add(${i})`)}`,
  ],
  [
    "600 pairs joined with && and ||",
    each(600, (i) => `a === ${i} && b${i}`, " ||\n"),
  ],
  ["a ?: chain of 600", `${each(600, (i) => `a === ${i} ? ${i} :\n`)}0`],
  [
    "an else if chain of 300",
    `function () { ${each(300, (i) => `if (a === ${i}) { return ${i}; }`, " else ")} }`,
  ],
  ["100 nested arrays", nested(100, "[", "1", "]")],
  ["100 nested objects", nested(100, "{ a: ", "1", " }")],
  ["100 nested calls", nested(100, "f(", "1", ")")],
  ["100 nested parentheses", nested(100, "(", "a", ")")],
  ["100 nested functions", nested(100, "function () { return ", "1", "; }")],
  [
    "100 nested if statements",
    `function () { ${nested(100, "if (a) { ", "return true;", " }")} }`,
  ],
  ["100 nested template literals", nested(100, "`a${", "b", "}`")],
  // Deeper than any real file: a rule that called itself for each level failed on 168 (#386).
  ...(
    [
      ["if", "if (a) { ", " }"],
      ["for", "for (;;) { ", " }"],
      ["try", "try { ", " } finally { f(); }"],
      ["switch", "switch (a) { default: ", " }"],
      ["do", "do { ", " } while (b);"],
    ] as const
  ).map(([name, open, close]): [string, string] => [
    `600 nested ${name} statements`,
    `function () { ${nested(600, open, "return true;", close)} }`,
  ]),
];

const suitelet = (value: string) => `/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["N/log", "N/query", "N/record"], (log, query, record) => {
  const atModuleScope = ${value};
  log.debug("after", "the long expression");
  const onRequest = (context) => {
    query.runSuiteQL({ query: ${value} });
    log.debug("title", ${value});
    record.load({ type: "customer", id: ${value} });
  };
  return { onRequest };
});
`;

const client = (value: string) => `/**
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 */
import * as currentRecord from "N/currentRecord";
export const pageInit = (context) => {
  document.body.innerHTML = ${value};
};
export const validateField = ${value};
`;

const library20 = (value: string) => `var top = ${value};
/**
 * @NApiVersion 2.0
 */
define(["N/record"], function (record) {
  function make(a) {
    let b = ${value};
    return b;
  }
  return { make: make };
});
`;

const restlet20 = (value: string) => `/**
 * @NApiVersion 2.0
 * @NScriptType Restlet
 */
define(["N/log"], function (log) {
  log.debug("title", "at module scope");
  function get() {
    return ${value};
  }
  return { get: get };
});
`;

/** Lints `shapes` in each kind of file, and checks that no rule failed on one. */
function reads(
  plugins: string[],
  kinds: Record<string, (value: string) => string>,
  shapes = SHAPES,
) {
  return async (t: { test: typeof test }) => {
    const files = Object.fromEntries(
      shapes.flatMap(([, value], i) =>
        Object.entries(kinds).map(([kind, file]) => [
          `${i}-${kind}.js`,
          file(value),
        ]),
      ),
    );
    const linter = { rules: { preset: "none" } };
    const found = await lintProject(JSON.stringify({ linter, plugins }), files);
    for (const [i, [shape]] of shapes.entries()) {
      await t.test(shape, () => {
        const here = found.filter((d) => d.file.startsWith(`${i}-`));
        // A file Biome cannot parse, or a rule that failed. lintProject() throws on a failure
        // that Biome reports without a position, as 2.6.11 does.
        const failed = here.filter(
          (d) => d.category !== "plugin" || / errored: /.test(d.message),
        );
        assert.deepEqual(messages(failed), []);
        // The call after the expression is still found, so the rules read past it.
        assert.equal(matching(here, /log\.debug\(\)/).length, 1);
      });
    }
  };
}

// Every test at once: lintProject() bounds how many Biome processes run.
describe("concurrent", { concurrency: true }, () => {
  test(
    "every rule reads long and deeply nested expressions",
    reads(rule(...Object.keys(RULES)), { client, library20, suitelet }),
  );

  test(
    "every rule reads what a RESTlet returns in 600 parentheses",
    reads(rule(...Object.keys(RULES)), { restlet20 }, [
      ["600 nested parentheses", nested(600, "(", "a", ")")],
    ]),
  );

  // The presets hold the same rules, so one shape shows that they run.
  for (const preset of ["minimal", "recommended", "strict"]) {
    test(
      `the ${preset} preset reads a long expression`,
      reads(rule(`presets/${preset}`), { suitelet }, SHAPES.slice(0, 1)),
    );
  }
});
