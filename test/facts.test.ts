// The rules over facts (src/facts/, ADR 0021): what they may read, and that they lint long and
// deep code in a time that grows with the code. A rule joins these tests when it moves.
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { parseSync } from "oxc-parser";
import { lintProject } from "../scripts/diagnostics.ts";
import { matching, messages } from "./helpers.ts";

const src = new URL("../src/", import.meta.url);

/** The modules of src/ that a module imports for its code, not for its types. */
function imports(module: URL): URL[] {
  const { staticImports } = parseSync(
    fileURLToPath(module),
    readFileSync(module, "utf8"),
  ).module;
  return staticImports
    .filter(({ entries }) => !entries.length || entries.some((e) => !e.isType))
    .map(({ moduleRequest }) => moduleRequest.value)
    .filter((path) => path.startsWith("."))
    .map((path) => new URL(path, module));
}

const RULES = readdirSync(new URL("rules/", src))
  .filter((file) =>
    imports(new URL(`rules/${file}`, src)).some(({ href }) =>
      href.endsWith("/facts/rule.ts"),
    ),
  )
  .map((file) => file.slice(0, -".ts".length));

/** Whether a module reports with Biome's own function, which in a bundle is the old engine's. */
const reportsItself = (module: URL) =>
  parseSync(fileURLToPath(module), readFileSync(module, "utf8"))
    .module.staticImports.flatMap(({ entries }) => entries)
    .some(({ importName }) => importName.name === "registerDiagnostic");

test("the facts and the rules over them use nothing of the old engine", () => {
  assert.ok(RULES.length > 0);
  const old = new Set(
    ["lib/file.ts", "lib/walk.ts"].map((path) => new URL(path, src).href),
  );
  const facts = readdirSync(new URL("facts/", src)).filter((file) =>
    file.endsWith(".ts"),
  );
  for (const start of [
    ...facts.map((file) => `facts/${file}`),
    ...RULES.map((name) => `rules/${name}.ts`),
  ]) {
    const seen = new Map([[new URL(start, src).href, start]]);
    for (const [href, path] of seen) {
      assert.ok(!old.has(href), `${path} is the old engine`);
      assert.ok(
        href.endsWith("/facts/rule.ts") || !reportsItself(new URL(href)),
        `${path} imports registerDiagnostic: report with what the rule is given`,
      );
      for (const next of imports(new URL(href)))
        if (!seen.has(next.href))
          seen.set(next.href, `${path} > ${next.href.slice(src.href.length)}`);
    }
  }
});

test("a rule over facts holds its data", () => {
  const twoFiles = RULES.filter((name) =>
    existsSync(new URL(`../scripts/rules/${name}.ts`, import.meta.url)),
  );
  assert.deepEqual(twoFiles, []);
});

/**
 * A plugin that runs every rule over facts on a file, and reports how long each took. Timed
 * inside, so waiting for a Biome process does not count.
 */
const timer = `import { ast, defineRule, registerDiagnostic } from "@biomejs/runtime/plugin";
${RULES.map((name) => `import { ${name} } from "./node_modules/biome-plugin-suitescript/dist/rules/${name}.js";`).join("\n")}
export const timer = defineRule({
  query: ast("JS_MODULE", "JS_SCRIPT", { semantic: true }),
  run(root, context) {
    for (const [name, rule] of Object.entries({ ${RULES.join(", ")} })) {
      const start = Date.now();
      rule.run(root, context);
      registerDiagnostic(root, "information", name + " took " + (Date.now() - start) + " ms");
    }
  },
});
`;

const each = (count: number, part: (i: number) => string, separator = "") =>
  Array.from({ length: count }, (_, i) => part(i)).join(separator);

/** What the rules read, in each shape: Biome's parser refuses more than 3,072 levels of code. */
const LONG: [name: string, code: string, reported: number][] = [
  [
    "20 chains of 1,400 calls",
    each(
      20,
      () => `a${each(700, () => '\n.postMessage({}, "*").toSource()')};\n`,
    ),
    28_000,
  ],
  [
    "20 sums of 1,000 parts",
    each(20, () => `f(${each(1000, () => "a.toSource()", " +\n")});\n`),
    20_000,
  ],
  [
    "20 times 300 nested calls",
    each(20, () => `${"a.toSource(".repeat(300)}1${")".repeat(300)};\n`),
    6000,
  ],
  [
    "20 times 300 nested functions",
    each(
      20,
      () =>
        `x = ${"function () { a.toSource(); return ".repeat(300)}1${"; }".repeat(300)};\n`,
    ),
    6000,
  ],
  [
    "20 times 300 nested objects",
    each(
      20,
      () => `x = ${"{ isOnline: true, a: ".repeat(300)}1${" }".repeat(300)};\n`,
    ),
    6000,
  ],
  [
    "20 times 500 assignments in one",
    each(20, () => `${"a.isOnline = ".repeat(500)}true;\n`),
    20,
  ],
  [
    "20,000 calls one after the other",
    "a.toSource();\n".repeat(20_000),
    20_000,
  ],
];

// When this was written no rule took more than 0.4 seconds, and one that read the text of each
// callee took 5 on the chains, for each has the text of all before it.
const LIMIT_MS = 2000;

test("the rules over facts lint long and deeply nested code in time", async (t) => {
  const found = await lintProject(
    JSON.stringify({
      files: { maxSize: 10_000_000 },
      linter: { rules: { preset: "none" } },
      plugins: ["./timer.mjs"],
    }),
    {
      ...Object.fromEntries(LONG.map(([, code], i) => [`${i}.js`, code])),
      "timer.mjs": timer,
    },
  );
  for (const [i, [name, , reported]] of LONG.entries()) {
    await t.test(name, () => {
      const here = found.filter((d) => d.file === `${i}.js`);
      const times = messages(matching(here, / took \d+ ms$/));
      assert.equal(times.length, RULES.length, "every rule ran to its end");
      assert.ok(
        here.length - times.length >= reported,
        "the rules read it all",
      );
      assert.deepEqual(
        times.filter(
          (message) => Number(/(\d+) ms$/.exec(message)?.[1]) > LIMIT_MS,
        ),
        [],
      );
    });
  }
});
