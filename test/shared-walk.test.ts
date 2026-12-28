// The rules of a config's bundle share one walk of each file (ADR 0020, src/lib/walk.ts), or
// the facts about it (ADR 0021, src/facts/).
// That works when Biome calls the bundle's exports by name, all of them for one root before the
// next. Biome does not promise that, so here they are called in other orders, and some never:
// the findings must stay what the rules' own files report, on the same root.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import { FIXTURES, lintProject } from "../scripts/diagnostics.ts";
import { PRESETS } from "../scripts/rule-sources.ts";
import { messages, STRICT } from "./helpers.ts";

const BUNDLE = "./node_modules/biome-plugin-suitescript/dist/bundles/strict.js";
const WALK = "biome-plugin-suitescript";
const RULES = PRESETS.strict.map((rule) => `${WALK}/${rule}`);

/** Lints with one plugin: a path, or the text of one. */
const lintWith = (
  plugin: { text: string } | string[],
  files: Record<string, string>,
  failures?: string[],
) =>
  lintProject(
    JSON.stringify({
      html: { experimentalFullSupportEnabled: true },
      linter: { rules: { preset: "none" } },
      plugins: Array.isArray(plugin) ? plugin : ["./plugin.mjs"],
    }),
    Array.isArray(plugin) ? files : { ...files, "plugin.mjs": plugin.text },
    failures,
  );

/** A plugin with these exports of the bundle, under names that Biome calls in this order. */
const inOrder = (exports: string[]) => ({
  text: `export { ${exports.map((name, i) => `"${name}" as r${1000 + i}`)} } from "${BUNDLE}";\n`,
});

describe("concurrent", { concurrency: true }, () => {
  test("a bundle's findings do not depend on the order of its exports, or on all being called", async (t) => {
    // Every fourth fixture: test/bundles.test.ts lints them all in the order Biome has.
    const files = Object.fromEntries(
      FIXTURES.filter((_, i) => i % 4 === 0).map((name) => [
        name,
        readFileSync(new URL(`fixtures/${name}`, import.meta.url), "utf8"),
      ]),
    );
    const expected = await lintWith(STRICT, files);
    assert.ok(expected.length > 0);
    const middle = RULES.length / 2;
    const orders = {
      "the walk half way": [
        ...RULES.slice(0, middle),
        WALK,
        ...RULES.slice(middle),
      ],
      "the walk last, and the rules backwards": [WALK, ...RULES].reverse(),
      "without the walk": RULES,
    };
    await Promise.all(
      Object.entries(orders).map(([name, order]) =>
        t.test(name, async () => {
          assert.deepEqual(await lintWith(inOrder(order), files), expected);
        }),
      ),
    );
  });

  test("a rule never reports what the walk found on another root", async (t) => {
    // Two roots with one path, as a file has before and after an edit: with other code, with
    // only a comment before it that moves it, and the same.
    const two = (first: string, second: string) =>
      `<script>\n${first}</script>\n<script>\n${second}</script>\n`;
    // Reported by a rule of the walk and by a rule over facts (src/facts/).
    const script = 'define(["N/nope"], () => {});\nthing.toSource();\n';
    const files = {
      "code.html": two(script, `${script}log.debug("x");\n`),
      "comment.html": two(script, `// moved\n${script}`),
      "same.html": two(script, script),
    };
    // This finding has a code fix, which Biome takes once, and only for the root it is at.
    const fixed = 'define(["N/record.js"], () => {});\n';
    const withFix = { "fix.html": two(fixed, fixed) };

    /** Biome gives the plugin each root, and the plugin calls the exports as it likes. */
    const calls = (atFirst: string, atSecond: string) => ({
      text: `import * as bundle from "${BUNDLE}";
import { defineRule } from "@biomejs/runtime/plugin";
const { "${WALK}": walk, ...rest } = bundle;
const rules = Object.values(rest);
const seen = new Map();
export const plugin = defineRule({
  query: walk.query,
  run(...root) {
    const path = root[1].filePath;
    const first = seen.get(path) ?? root;
    const second = root;
    if (seen.has(path)) {
      ${atSecond}
    } else {
      seen.set(path, root);
      ${atFirst}
    }
  },
});
`,
    });
    const each = (root: string) =>
      `for (const rule of rules) rule.run(...${root});`;
    const walk = (root: string) => `walk.run(...${root});`;
    const check = async (
      linted: Record<string, string>,
      without: [string, string],
      orders: Record<string, [string, string]>,
    ) => {
      const expected = await lintWith(calls(...without), linted);
      const half = await lintWith(calls("", each("second")), linted);
      assert.ok(half.length > 0 && expected.length > half.length);
      await Promise.all(
        Object.entries(orders).map(([name, order]) =>
          t.test(name, async () => {
            assert.deepEqual(await lintWith(calls(...order), linted), expected);
          }),
        ),
      );
    };
    await check(files, ["", `${each("first")} ${each("second")}`], {
      "a rule at a time": [
        "",
        `${walk("first")} ${walk("second")} for (const rule of rules) { rule.run(...first); rule.run(...second); }`,
      ],
      "the walk of the first root only": [
        "",
        `${walk("first")} ${each("second")} ${each("first")}`,
      ],
      "the walk of the second root between": [
        "",
        `${walk("first")} ${walk("second")} ${each("first")} ${each("second")}`,
      ],
    });
    await check(withFix, [each("first"), each("second")], {
      "a code fix, and the walk after the rules": [
        `${each("first")} ${walk("first")}`,
        `${each("second")} ${walk("second")}`,
      ],
      "a code fix, and the walk of the first root only": [
        `${walk("first")} ${each("first")}`,
        each("second"),
      ],
    });
    // Each rule twice on one root, which Biome does not do either.
    const twice = `${each("first")} ${each("first")}`;
    await check(withFix, [twice, each("second")], {
      "a code fix, and each rule twice after one walk": [
        `${walk("first")} ${twice}`,
        each("second"),
      ],
    });
  });

  test("a rule that fails takes no other rule's findings with it", async () => {
    const plugin = [
      fileURLToPath(
        new URL("reporters/shared-walk.ts", import.meta.url),
      ).replace(/\\/g, "/"),
    ];
    const run = async (fails: string) => {
      const failures: string[] = [];
      const found = await lintWith(
        plugin,
        { "a.js": `before();\n${fails}();\nafter();\n` },
        failures,
      );
      const failed = (message: string) =>
        /^Rule (\S+) errored: /.exec(message)?.[1];
      return {
        failed: [...messages(found), ...failures]
          .flatMap((message) => failed(message) ?? [])
          .sort(),
        found: messages(found).filter((message) => !failed(message)),
      };
    };
    const all = (call: string, ...rules: string[]) =>
      rules.map((name) => `${name} ${call}()`);
    // A rule over facts stops where it failed, in both cases.
    const facts = ["facts", "factsFail"];
    assert.deepEqual(await run("throw_"), {
      failed: ["rules/factsFail", "rules/throws"],
      found: [
        ...all("before", ...facts, "first", "last", "nests", "throws"),
        ...all("throw_", "facts", "first", "last", "nests"),
        ...all("after", "facts", "first", "last", "nests", "throws"),
      ],
    });
    // Biome ends the call, so the walk fails too and the rule stops where it failed.
    assert.deepEqual(await run("nest"), {
      failed: ["rules", "rules/factsFail", "rules/nests"],
      found: [
        ...all("before", ...facts, "first", "last", "nests", "throws"),
        ...all("nest", "facts", "first", "last", "throws"),
        ...all("after", "facts", "first", "last", "throws"),
      ],
    });
  });
});

test("every kind of root this Biome has is one that the rules' queries ask for", () => {
  const types = readFileSync(
    new URL("../node_modules/@biomejs/runtime/js_ast.d.ts", import.meta.url),
    "utf8",
  );
  const [, union = ""] = /export type AnyJsRoot =([^;]*);/.exec(types) ?? [];
  const source = readFileSync(
    new URL("../src/facts/rule.ts", import.meta.url),
    "utf8",
  );
  const kinds = [...union.matchAll(/\w+/g)].map(([type]) => {
    const kind = new RegExp(
      `interface ${type}\\b[^{]*\\{\\s*readonly kind: "(\\w+)"`,
    ).exec(types)?.[1];
    assert.ok(kind, type);
    return kind;
  });
  assert.ok(kinds.length > 5);
  assert.deepEqual(
    kinds.filter((kind) => !source.includes(`"${kind}"`)),
    [],
  );
});
