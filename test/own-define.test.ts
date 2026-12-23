// Which files have a `define` of their own (hasOwnDefine, src/lib/define.ts), seen through
// `minimal`: no check that depends on `define` reports such a file (#345).
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { type Diagnostic, lintProject } from "../scripts/diagnostics.ts";
import { assertReports, matching, messages } from "./helpers.ts";

const TAG = `/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
`;
/** NetSuite refuses a Suitelet with this `define`: it returns no entry point. */
const NO_ENTRY_POINT = "define([], () => ({ helper: 1 }));";
/** NetSuite refuses a script with this in place of a `define`. */
const REQUIRE = 'require(["N/log"], (log) => log.debug("a", "b"));';

/** The `minimal` findings in each file, linted together, with `tag` at its top. */
const minimal = (
  files: Record<string, string>,
  tag = TAG,
): Promise<Diagnostic[]> =>
  lintProject(
    JSON.stringify({
      linter: { rules: { preset: "none" } },
      plugins: ["biome-plugin-suitescript/presets/minimal"],
    }),
    Object.fromEntries(
      Object.entries(files).map(([name, text]) => [name, `${tag}${text}\n`]),
    ),
  );

/** One declaration of the file's own `define` each, beside a call that would be reported. */
const OWN: Record<string, string> = {
  "array-pattern.js": "const [define] = [() => {}];",
  "arrow-parameter.js": "const f = (define) => define;",
  "bare-parameter.js": "const f = define => define;",
  "catch.js": "try { f(); } catch (define) { f(define); }",
  "class-method-parameter.js": "class A { load(define) { return define; } }",
  "class.js": "class define {}",
  "const.js": "const define = (deps, factory) => factory(...deps);",
  "function-expression-name.js": "const f = function define() {};",
  "function.js": "function define(deps, factory) { return factory(...deps); }",
  "import-default.js": 'import define from "./define";',
  "import-equals.ts": 'import define = require("./define");',
  "import-named.js": 'import { define } from "./define";',
  "import-namespace.js": 'import * as define from "./define";',
  "import-renamed.js": 'import { x as define } from "./define";',
  "loop.js": "for (const define of [1]) { f(define); }",
  "nested-var.js": "function f() { var define; return define; }",
  "object-pattern.js": 'const { define } = require("./define");',
  "parameter-property.ts":
    "class A { constructor(private define: unknown) {} }",
  "renamed-pattern.js": "const f = ({ shim: { d: define } = {} }) => define;",
  "rest-parameter.js": "const f = (...define) => define;",
  "var-with-value.js": 'var define = require("amdefine")(module);',
};

/** Declarations of NetSuite's `define`, and what only says the word. */
const GLOBAL: Record<string, string> = {
  "assigned.js": "if (!define) { define = () => {}; }",
  "declare-const.ts":
    "declare const define: (deps: string[], factory: () => unknown) => void;",
  "declare-function.ts":
    "declare function define(deps: string[], factory: () => unknown): void;",
  "file-level-var.js": "var requirejs, define;",
  "member.js": 'const o = { define: 1 }; o.define = "define"; // const define',
};

/** Whole files: how code hands NetSuite's `define`, or its own, to a call. */
const WHOLE: Record<string, string> = {
  "exports-an-entry-point.js": `import { define } from "./define";
${NO_ENTRY_POINT}
export const onRequest = () => {};`,
  "exports-none.js": `const define = globalThis.define;
define([], () => ({ onRequest: () => {} }));
export const other = 1;`,
  "guarded-amdefine.js": `if (typeof define !== "function") {
  var define = require("amdefine")(module);
}
define([], () => ({ onRequest: () => {} }));
${REQUIRE}`,
  "member-of-a-parameter.js": `(function (root) {
  var define = root.define;
  define([], () => ({ onRequest: () => {} }));
})(globalThis);
${REQUIRE}`,
  "nested-define.js": `define([], () => {
  define([], () => ({ other: 1 }));
  return { onRequest: () => {} };
});
const f = (define) => define;`,
  "never-called.js": `const f = (define) => define;
${REQUIRE}`,
  "passed-to-a-function.js": `function wrap(define) {
  define([], () => ({ onRequest: () => {} }));
}
wrap(define);
${REQUIRE}`,
  "two-calls.js": `function wrap(define) {
  define([], () => ({ onRequest: () => {} }));
}
wrap(define);
${NO_ENTRY_POINT}`,
  // NetSuite refuses this one, and nothing says so: the cost of not guessing.
  "wrapper.js": `(function (define) {
  ${NO_ENTRY_POINT}
})(typeof define === "function" ? define : () => {});`,
};

const withCall = (files: Record<string, string>) =>
  Object.fromEntries(
    Object.entries(files).map(([name, text]) => [
      name,
      `${text}\n${NO_ENTRY_POINT}\n${REQUIRE}`,
    ]),
  );

describe("concurrent", { concurrency: true }, () => {
  test("each way to declare or import a define makes it the file's own", async () => {
    const out = await minimal(withCall(OWN));
    assert.deepEqual(messages(out), [], JSON.stringify(out));
  });

  test("no file with its own define is reported, whatever its define does", async () => {
    const out = await minimal(WHOLE);
    assert.deepEqual(messages(out), [], JSON.stringify(out));
  });

  test("a declaration of NetSuite's define is not the file's own", async () => {
    const out = await minimal(withCall(GLOBAL));
    const reported = matching(out, /returns no Suitelet entry point/);
    assert.deepEqual(
      reported.map((d) => d.file).sort(),
      Object.keys(GLOBAL).sort(),
    );
  });

  test("a rule that does not depend on define still reports such a file", async () => {
    const out = await minimal(
      { "tag.js": "const define = () => {};" },
      "/** @NApiVersion 3.0 */\n",
    );
    assertReports(out, /@NApiVersion/, "error");
  });
});
