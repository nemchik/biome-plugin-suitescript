// A rule remembers what it worked out about a file until the next one: the facts of src/facts/,
// and the old helpers of src/lib/ (`perFile`), which rules over facts use too. It must never
// answer for one file with what it knows of another, and must do no more work for each line of a
// long file than of a short one. The work is counted, not timed: the count is the same on every
// machine and under any load.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { applyFixes, lintProject } from "../scripts/diagnostics.ts";

const rulesDir = new URL("../src/rules/", import.meta.url);
const rules = readdirSync(rulesDir)
  .filter((file) => file.endsWith(".ts"))
  .map((file) => file.slice(0, -".ts".length));

test("every rule is defined with src/facts/rule.ts's rule, or src/lib/file.ts's defineRule, which tell where a file starts", () => {
  const without = rules.filter((name) => {
    const source = readFileSync(new URL(`${name}.ts`, rulesDir), "utf8");
    return !/import \{ rule \} from "\.\.\/facts\/rule\.ts"|import \{[^}]*\bdefineRule\b[^}]*\} from "\.\.\/lib\/file\.ts"/.test(
      source,
    );
  });
  assert.deepEqual(without, []);
});

/**
 * What remembers something about a file, and how many rules report it for each call: a fact of
 * src/facts/, for two rules over facts, and an old helper, for one of them and an old rule.
 */
const MEMORIES = { "facts.ts": 2, "file-memory.ts": 2 };

/** What the rules in a file of test/reporters/ report for each call in the files. */
async function remembered(reporter: string, files: Record<string, string>) {
  const path = fileURLToPath(
    new URL(`reporters/${reporter}`, import.meta.url),
  ).replace(/\\/g, "/");
  const found = await lintProject(
    JSON.stringify({
      html: { experimentalFullSupportEnabled: true },
      linter: { rules: { preset: "none" } },
      plugins: [path],
    }),
    files,
  );
  return found.map(({ file, message }) => {
    const [, worked, text] = /^(\d+) (.*)$/.exec(message) ?? [];
    return { file, text, worked: Number(worked) };
  });
}

for (const [reporter, rules] of Object.entries(MEMORIES)) {
  test(`an answer about a file is worked out once, and is never another file's (${reporter})`, async () => {
    // Far more files than Biome has threads, so each thread lints several with one copy.
    const count = 200;
    const files = Object.fromEntries(
      Array.from({ length: count }, (_, i) => [
        `file${i}.js`,
        `// first${i}(1);\nfirst${i}(1);\nsecond(2);\nthird(nested(3));\n`,
      ]),
    );
    const found = await remembered(reporter, files);
    assert.equal(found.length, 4 * rules * count);
    const answers = new Map<string, number>();
    for (const { file, text, worked } of found) {
      assert.equal(text, `first${file.replace(/\D/g, "")}(1);`);
      // The same count at each of the file's calls, for every rule: it was worked out once.
      assert.equal(
        worked,
        answers.get(file) ?? worked,
        `${file} is worked out once`,
      );
      answers.set(file, worked);
    }
    assert.ok(
      Math.max(...answers.values()) > 1,
      "one copy of the rule linted several files",
    );
  });

  // The path stays the same, as when an editor lints a file again after an edit.
  test(`an answer about one script of a .vue file is not used for its other script (${reporter})`, async () => {
    const found = await remembered(reporter, {
      "two.vue":
        "<script>\n// first(1);\nfirst(1);\n</script>\n<script setup>\n// second(2);\nsecond(2);\n</script>\n",
    });
    assert.deepEqual(
      found.map(({ text }) => text).sort(),
      ["first(1);", "second(2);"].flatMap((text) => Array(rules).fill(text)),
    );
  });
}

test("a fact and an old helper answer anew for each text a file gets, and a code fix is made from it", async () => {
  const fixes = fileURLToPath(new URL("reporters/fixes.ts", import.meta.url));
  const fixed = await applyFixes([fixes.replace(/\\/g, "/")], "mr-mixed.js");
  assert.equal(fixed.match(/return 9;/g)?.length, 2, fixed);
});

test("a rule over facts can give the same code fix in two scripts of one text", async () => {
  const fixes = fileURLToPath(new URL("reporters/fixes.ts", import.meta.url));
  const script = "<script>\nf(1);\n</script>\n";
  const found = await lintProject(
    JSON.stringify({
      html: { experimentalFullSupportEnabled: true },
      linter: { rules: { preset: "none" } },
      plugins: [fixes.replace(/\\/g, "/")],
    }),
    { "same.html": script + script },
  );
  assert.deepEqual(
    found.map(({ line, message }) => [line, message]),
    [
      [2, "1 is below 9"],
      [5, "1 is below 9"],
    ],
  );
});

interface Work {
  /** Nodes and tokens read with `children()`, `childrenWithTokens()`, `ancestors()` and `descendants()`, and the bindings of a scope. */
  nodes: number;
  /** The length of every text read from the nodes given, or read that way. */
  characters: number;
  /** Calls of `descendants()` on the file's root. */
  searches: number;
}

/**
 * A plugin that runs these rules and reports what each read, at a last call `LAST()`. They share
 * what they work out about the file, and the first one that asks is charged for it.
 */
const counter = (
  rules: string[],
) => `import { ast, defineRule, registerDiagnostic } from "@biomejs/runtime/plugin";
${rules.map((name) => `import { ${name} } from "./node_modules/biome-plugin-suitescript/dist/rules/${name}.js";`).join("\n")}
const rules = { ${rules.join(", ")} };
const total = {};
let work;
const baseOf = (node) => Object.getPrototypeOf(Object.getPrototypeOf(node));
const watched = (node) => {
  if (Object.hasOwn(node, "text")) return node;
  const { get } = Object.getOwnPropertyDescriptor(baseOf(node), "text");
  return Object.defineProperty(node, "text", {
    get() {
      const text = get.call(node);
      work.characters += text.length;
      return text;
    },
  });
};
let patched = false;
const patch = (base, scope) => {
  patched = true;
  const { bindings } = scope;
  scope.bindings = function () {
    const found = bindings.call(this);
    work.nodes += found.length;
    return found;
  };
  for (const name of ["ancestors", "children", "childrenWithTokens", "descendants"]) {
    const read = base[name];
    base[name] = function (...args) {
      if (name === "descendants" && !this.parent) work.searches++;
      const nodes = [...read.apply(this, args)];
      work.nodes += nodes.length;
      return nodes.map((n) => (n.children ? watched(n) : n));
    };
  }
};
const kinds = [...new Set(["JS_CALL_EXPRESSION", ...Object.values(rules).flatMap((rule) => rule.query.kinds)])];
export const counter = defineRule({
  query: ast(...kinds, { semantic: true }),
  run(node, context) {
    if (!patched) patch(baseOf(node), Object.getPrototypeOf(context.model.globalScope()));
    if (node.kind === "JS_CALL_EXPRESSION" && node.callee?.text === "LAST") {
      registerDiagnostic(node, "information", "read " + JSON.stringify(total));
      return;
    }
    for (const [name, rule] of Object.entries(rules)) {
      if (!rule.query.kinds.includes(node.kind)) continue;
      work = total[name] ??= { characters: 0, nodes: 0, searches: 0 };
      rule.run(watched(node), context);
    }
  },
});
`;

/** A function of a user event script, with what such a script does most. */
const step = (i: number) => `
/** Handles step ${i}. */
function step${i}(context) {
  const rec = context.newRecord;
  const id = rec.getValue({ fieldId: "custbody_a${i}" });
  if (!id || id === "x${i}") return null;
  var total${i} = 0;
  for (let line = 0; line < rec.getLineCount({ sublistId: "item" }); line++) {
    total${i} += Number(rec.getSublistValue({ sublistId: "item", fieldId: "amount", line }));
  }
  log.debug({ title: "step ${i}", details: \`total \${total${i}} \` + id });
  const found = search.create({ type: "customer", columns: ["entityid"] });
  found.run().each((r) => {
    helper.keep(r.id, total${i});
    return true;
  });
  try {
    record.load({ type: "customer", id }).save();
  } catch (e) {
    log.error("failed", e.message);
  }
  // Step ${i} is done.
  return total${i};
}
`;

/** A named window message handler that checks where its message is from. */
const handler = (i: number) => `
function onMessage${i}(event) {
  if (event.origin.indexOf("https://a.example") < 0) return;
  helper.keep(event.data);
}
window.addEventListener("message", onMessage${i});
`;

const steps = (count: number) =>
  Array.from({ length: count }, (_, i) => step(i)).join("");

/**
 * The shapes of file whose module and script type the rules find in different ways, two that
 * repeat a name or a `return`, and one that names its modules in variables.
 */
const SHAPES: Record<string, (count: number) => string> = {
  amd: (count) => `/** @NApiVersion 2.1\n * @NScriptType UserEventScript */
define(["N/log", "N/record", "N/search", "./helper"], (log, record, search, helper) => {
${steps(count)}
  return { afterSubmit: (context) => step0(context) };
});
`,
  // Named message handlers, and a second `define` beside the one that holds nearly all.
  client: (count) => `define(["N/record", "./helper"], (record, helper) => {
${steps(count)}
${Array.from({ length: count }, (_, i) => handler(i)).join("")}
  return { step0 };
});
define(["N/search"], (search) => search);
`,
  esm: (count) => `/** @NApiVersion 2.1\n * @NScriptType UserEventScript */
import * as log from "N/log";
import * as record from "N/record";
import * as search from "N/search";
import * as helper from "./helper";
${steps(count)}
export const afterSubmit = (context) => step0(context);
`,
  library: (
    count,
  ) => `define(["N/record", "N/search", "./helper"], (record, search, helper) => {
${steps(count)}
  return { step0 };
});
`,
  // Two functions that declare the same `var` names (#386).
  names: (count) => {
    const body = Array.from(
      { length: count * 5 },
      (_, i) => `var t${i} = context.type; if (t${i} === "create") f(${i});`,
    ).join("\n");
    return `/** @NApiVersion 2.1\n * @NScriptType UserEventScript */
define([], () => ({
  beforeLoad: (context) => { ${body} },
  afterSubmit: (context) => { ${body} },
}));
`;
  },
  // No module at all, and `log`, `record` and `search` are globals.
  plain: (count) => `/** @NApiVersion 2.0 */\n${steps(count)}`,
  // A `define` callback that returns the same object from many places (#386).
  returns: (count) => `/** @NApiVersion 2.1\n * @NScriptType UserEventScript */
define(["./helper"], (helper) => {
  const api = { afterSubmit: () => {} };
${Array.from({ length: count * 5 }, (_, i) => `  if (helper.a${i}) return api;`).join("\n")}
  return api;
});
`,
  // Plain JavaScript that names each module, and each list of them, in a variable (#402).
  variables: (count) => `${steps(count)}
${Array.from({ length: count * 5 }, (_, i) => `var list${i} = ["./a${i}"]; require(name${i}); if (amd) define(list${i}, () => ({}));`).join("\n")}
`,
};

async function read(
  source: string,
  names = rules,
): Promise<Record<string, Work>> {
  const found = await lintProject(
    JSON.stringify({
      linter: { rules: { preset: "none" } },
      plugins: ["./counter.mjs"],
    }),
    { "counter.mjs": counter(names), "script.js": `${source}LAST();\n` },
  );
  const report = found.find(({ message }) => message.startsWith("read {"));
  assert.ok(report, `no report, got ${JSON.stringify(found.slice(0, 3))}`);
  return JSON.parse(report.message.slice("read ".length));
}

/** What a rule that asks for the comments reads, alone: beside others, one of them may pay for it. */
const readComments = async (source: string) =>
  (await read(source, ["requireApiVersion"])).requireApiVersion?.characters ??
  0;

test("the comments of a long concatenation are read without its text at each level", async () => {
  const joined = (count: number) =>
    `/** @NApiVersion 2.1 */\nconst links = ${Array.from({ length: count }, (_, i) => `"https://a.example/${i}" // ${i}\n`).join(" + ")};\n`;
  const [before, after] = await Promise.all([
    readComments(joined(20)),
    readComments(joined(80)),
  ]);
  assert.ok(before > 0);
  assert.ok(after <= 5 * before + 1000, `${before} -> ${after} characters`);
});

test("the comments of deeply nested functions are read without the text of each level", async () => {
  const nested = (depth: number) =>
    `/** @NApiVersion 2.1 */\n${"f(function () { g(); ".repeat(depth)}/* deep */${" });".repeat(depth)}\n`;
  const [before, after] = await Promise.all([
    readComments(nested(20)),
    readComments(nested(80)),
  ]);
  assert.ok(before > 0);
  assert.ok(after <= 5 * before + 1000, `${before} -> ${after} characters`);
});

for (const [shape, source] of Object.entries(SHAPES)) {
  test(`no rule does more work for each line of a longer ${shape} file`, async () => {
    const [short, long] = await Promise.all([
      read(source(5)),
      read(source(20)),
    ]);
    assert.ok(Object.keys(long).length > 90, "nearly every rule read the file");
    const grown = Object.entries(long).flatMap(([name, after]) => {
      const before = short[name] ?? { characters: 0, nodes: 0, searches: 0 };
      // Four times the steps are up to 4 times the work, and 16 when each reads the file.
      const more =
        after.nodes > 5 * before.nodes + 100 ||
        after.characters > 5 * before.characters + 1000 ||
        after.searches > before.searches;
      return more
        ? [`${name} ${JSON.stringify(before)} -> ${JSON.stringify(after)}`]
        : [];
    });
    assert.deepEqual(grown, []);
  });
}
