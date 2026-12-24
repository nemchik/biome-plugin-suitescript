// Which returns of a define() factory src/lib/entry-points.ts reads: amdReturnedNames, seen
// through the rule in `minimal` that reports a script returning no entry point, and
// knownReturnedNames, through the one that reports a library's module scope.
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { lintProject } from "../scripts/diagnostics.ts";
import { matching, rule } from "./helpers.ts";

/** Whether requireEntryPoint reports a Suitelet whose factory has this body. */
async function reported(body: string): Promise<boolean> {
  const config = JSON.stringify({
    linter: { rules: { preset: "none" } },
    plugins: rule("requireEntryPoint"),
  });
  const source = `/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["N/runtime"], (runtime) => {
  const onRequest = () => {};
  ${body}
});
`;
  const out = await lintProject(config, { "suitelet.js": source });
  return matching(out, /returns no Suitelet entry point/).length > 0;
}

/** Each statement that can hold a `return`, around one. */
const NESTED: Record<string, (statement: string) => string> = {
  block: (s) => `{ ${s} }`,
  catch: (s) => `try { runtime.x(); } catch (e) { ${s} }`,
  "do...while": (s) => `do { ${s} } while (runtime.x);`,
  else: (s) => `if (runtime.x) { runtime.y(); } else { ${s} }`,
  "else if": (s) =>
    `if (runtime.x) { runtime.y(); } else if (runtime.y) { ${s} }`,
  finally: (s) => `try { runtime.x(); } finally { ${s} }`,
  for: (s) => `for (let i = 0; i < 1; i++) { ${s} }`,
  "for...in": (s) => `for (const k in runtime) { ${s} }`,
  "for...of": (s) => `for (const k of runtime.x) { ${s} }`,
  "if without braces": (s) => `if (runtime.x) ${s}`,
  "labelled statement": (s) => `outer: { ${s} }`,
  "switch case": (s) => `switch (runtime.x) { case 1: ${s} }`,
  "switch default": (s) => `switch (runtime.x) { default: ${s} }`,
  try: (s) => `try { ${s} } catch (e) { runtime.x(); }`,
  while: (s) => `while (runtime.x) { ${s} }`,
};

// Every test at once: lintProject() bounds how many Biome processes run.
describe("concurrent", { concurrency: true }, () => {
  for (const [name, around] of Object.entries(NESTED)) {
    test(`a return in a nested statement is read: ${name}`, async () => {
      assert.equal(await reported(around("return { onRequest };")), false);
      // Every return can be read, and none has an entry point.
      assert.equal(await reported(around("return { other: 1 };")), true);
    });
  }

  for (const [name, body] of Object.entries({
    "a nested return of a call": "if (runtime.x) return make(); return {};",
    "a nested return of a changed variable":
      "const o = {}; if (runtime.x) { o.onRequest = onRequest; return o; } return {};",
    "a nested return of a variable declared beside it":
      "if (runtime.x) { const o = { onRequest }; return o; } return {};",
    "a nested return of a variable that shadows another":
      "const o = {}; if (runtime.x) { const o = { onRequest }; return o; } return o;",
    "a spread": "return { ...runtime.x, other: 1 };",
    "a top-level return of a call after a nested one":
      "if (runtime.x) return {}; return make();",
    "a variable declared twice":
      "var o = {}; var o = runtime.x(onRequest); return o;",
    "a variable given another value":
      "let o = { other: 1 }; o = runtime.x(onRequest); return o;",
    "a variable with a spread":
      "const o = { ...runtime.x, other: 1 }; return o;",
  })) {
    test(`one return that cannot be read hides them all: ${name}`, async () => {
      assert.equal(await reported(body), false);
    });
  }

  for (const [name, statement] of Object.entries({
    "another object's property first": "runtime.x = o.onRequest = onRequest;",
    "in parentheses": "o.handler = (o.onRequest = onRequest);",
    "the entry point first": "o.onRequest = o.handler = onRequest;",
    "the entry point last": "o.handler = o.onRequest = onRequest;",
    "three names": "o.a = o.b = o.onRequest = onRequest;",
  })) {
    test(`a chained assignment sets every name in it: ${name}`, async () => {
      const body = `const o = {}; ${statement} return o;`;
      assert.equal(await reported(body), false);
      // Every name can be read, and none is an entry point.
      const wrong = body.replaceAll("o.onRequest", "o.other");
      assert.equal(await reported(wrong), true);
    });
  }

  for (const [name, statement] of Object.entries({
    "a call that takes it": "o.other = Object.assign(o, { onRequest });",
    "a call that takes it, at the end of a chain":
      "o.other = o.more = Object.assign(o, { onRequest });",
    "a class": "o.other = class { go() { return o.helper(); } };",
    "a computed name in the chain": "o.other = o[runtime.x] = onRequest;",
    "a function another name holds too":
      "runtime.x = o.other = () => { o.onRequest = onRequest; };",
    "a function bound to it": "o.other = onRequest.bind(o);",
    "a function called at once":
      "o.other = (() => { o.onRequest = onRequest; })();",
    "a function called later through the object":
      "o.other = () => { o.onRequest = onRequest; }; o.other();",
    "a function in a wrapper": "o.other = runtime.x(() => o.helper());",
    "a function in an object": "o.other = { run: () => o.helper() };",
    "a plain read": "o.other = o.helper;",
    "a second name for it": "o.self = runtime.x = o;",
  })) {
    test(`a right side that uses the object hides its names: ${name}`, async () => {
      assert.equal(
        await reported(`const o = {}; ${statement} return o;`),
        false,
      );
    });
  }

  for (const [name, statement] of Object.entries({
    "a function at the end of a chain": "o.other = o.more = () => o.helper();",
    "a function expression": "o.other = function () { return o.helper(); };",
    "a function that would set a name":
      "o.other = () => { o.onRequest = onRequest; };",
    "an arrow function": "o.other = () => o.helper();",
  })) {
    test(`a function that only runs later hides no names: ${name}`, async () => {
      const body = `const o = {}; ${statement}`;
      assert.equal(await reported(`${body} return o;`), true);
      const right = `${body} o.onRequest = onRequest; return o;`;
      assert.equal(await reported(right), false);
    });
  }

  // The names decide whether an untagged file is a script or a library, whose module
  // scope noRefusedModuleScopeCalls checks.
  for (const [name, statement, library] of [
    [
      "a function that uses the object",
      "o.pageInit = () => o.helper();",
      false,
    ],
    ["a chain", "o.other = o.pageInit = () => o.helper();", false],
    // The right side may set more names, but takes none of those read away.
    [
      "a plain read",
      "o.pageInit = () => {}; o.fieldChanged = o.pageInit;",
      false,
    ],
    ["a call that takes it", "o.pageInit = search.x.bind(o);", false],
    [
      "a function in a wrapper",
      "o.pageInit = search.x(() => o.helper());",
      false,
    ],
    [
      "a function in an object",
      "o.pageInit = () => {}; o.other = { run: () => o.helper() };",
      false,
    ],
    ["a second name for it", "o.pageInit = () => {}; o.self = o;", false],
    [
      "a class",
      "o.pageInit = () => {}; o.K = class { go() { return o.helper(); } };",
      false,
    ],
    ["a computed name", "o.pageInit = o[search.x] = () => {};", false],
    ["a plain read and no entry point", "o.other = o.helper;", true],
    ["no entry point", "o.other = () => o.helper();", true],
    // A return, a spread or a use of the object that hides names hides none that can be read.
    [
      "a nested call",
      "o.pageInit = () => {}; if (found) return make();",
      false,
    ],
    [
      "a top-level call",
      "if (found) return { pageInit: () => {} }; return make();",
      false,
    ],
    ["a spread", "return { pageInit: () => {}, ...found };", false],
    ["a computed key", "return { pageInit: () => {}, [found]: 1 };", false],
    [
      "a variable with a spread",
      "const p = { ...found, pageInit: () => {} }; return p;",
      false,
    ],
    [
      "a variable given by a call",
      "const p = make(); p.pageInit = () => {}; return p;",
      false,
    ],
    [
      "an object another call takes",
      "o.pageInit = () => {}; Object.assign(o, found);",
      false,
    ],
    [
      "an object a function uses",
      "o.pageInit = () => {}; function go() { o.helper(); }",
      false,
    ],
    // Another value replaces the object, so its names are not returned.
    [
      "a variable given another value",
      "let p = { pageInit: () => {} }; p = make(); return p;",
      true,
    ],
    [
      "a variable declared again",
      "var p = { pageInit: () => {} }; var p = make(); return p;",
      true,
    ],
    // A function or a class with a member named like an entry point is a library's.
    [
      "a function expression with a member",
      "var _ = function (list) { return list; }; _.each = () => {}; return _;",
      true,
    ],
    [
      "an arrow function with a member",
      "const _ = (list) => list; _.each = () => {}; return _;",
      true,
    ],
    [
      "a function in parentheses with a member",
      "var _ = (function (list) { return list; }); _.each = () => {}; return _;",
      true,
    ],
    [
      "a function declaration with a member",
      "function Task() {} Task.execute = () => {}; return Task;",
      true,
    ],
    [
      "a class declaration with a member",
      "class Task {} Task.execute = () => {}; return Task;",
      true,
    ],
    [
      "a class expression with a member",
      "const Task = class {}; Task.execute = () => {}; return Task;",
      true,
    ],
    [
      "a function assigned later with a member",
      "let _; _ = (list) => list; _.each = () => {}; return _;",
      true,
    ],
    [
      "a function in a type assertion with a member",
      "const _ = ((list) => list) as any; _.each = () => {}; return _;",
      true,
    ],
    // The nested return gives the inner variable, not the outer object.
    [
      "a nested return of a variable that shadows an object",
      "const p = { pageInit: () => {} }; if (found) { const p = make(); return p; } return { helper: 1 };",
      true,
    ],
    [
      "a nested return of a destructured variable that shadows an object",
      "const p = { pageInit: () => {} }; if (found) { const { p } = make(); return p; } return { helper: 1 };",
      true,
    ],
    [
      "a nested return of a loop variable that shadows an object",
      "const p = { pageInit: () => {} }; for (const p of found) { return p; } return { helper: 1 };",
      true,
    ],
    [
      "a nested return of a caught value that shadows an object",
      "const p = { pageInit: () => {} }; try { make(); } catch (p) { return p; } return { helper: 1 };",
      true,
    ],
    [
      "a nested return of an outer object",
      "const p = { pageInit: () => {} }; if (found) { const q = make(); return p; } return { helper: 1 };",
      false,
    ],
    ["a call and no entry point", "if (found) return make();", true],
    ["a call alone", "return make();", true],
    ["a spread and no entry point", "return { ...found, other: 1 };", true],
  ] as const) {
    test(`an untagged file is told from a library by its names: ${name}`, async () => {
      const config = JSON.stringify({
        linter: { rules: { preset: "none" } },
        plugins: rule("noRefusedModuleScopeCalls"),
      });
      const source = `define(["N/search"], (search) => {
  const found = search.lookupFields({ type: "customer", id: 1, columns: ["email"] });
  const o = { helper: () => found };
  ${statement}
  return o;
});
`;
      const out = await lintProject(config, {
        [statement.includes(" as ") ? "untagged.ts" : "untagged.js"]: source,
      });
      assert.equal(matching(out, /search\.lookupFields/).length > 0, library);
    });
  }

  for (const [name, body] of Object.entries({
    "a nested return with no value": "if (runtime.x) return; return {};",
    "a return after the first top-level one":
      "return {}; if (runtime.x) return { onRequest };",
    "no return": "runtime.x();",
    "returns only in nested functions":
      "function a() { return { onRequest }; } const b = { get c() { if (runtime.x) return { onRequest }; } }; class D { e() { return { onRequest }; } } if (runtime.x) { runtime.y(() => { return { onRequest }; }); }",
  })) {
    test(`a factory that returns no entry point is reported: ${name}`, async () => {
      assert.equal(await reported(body), true);
    });
  }
});
