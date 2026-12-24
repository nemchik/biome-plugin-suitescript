// The rules of a config's bundle share one walk of each file (ADR 0020, src/lib/walk.ts).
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
    // Two roots with one path, as a file has before and after an edit. The first two calls of
    // `define` differ only in a comment before them, which moves the second.
    const files = {
      "two.vue": `<script>
define(["N/nope"], () => {});
</script>
<script setup>
// N/other
define(["N/nope"], () => {}); log.debug("x");
</script>
`,
    };
    /** Biome gives both roots, and at the second one the plugin calls the exports as it likes. */
    const calls = (order: string) => ({
      text: `import * as bundle from "${BUNDLE}";
import { defineRule } from "@biomejs/runtime/plugin";
const { "${WALK}": walk, ...rest } = bundle;
const rules = Object.values(rest);
const roots = [];
export const plugin = defineRule({
  query: walk.query,
  run(...root) {
    if (roots.push(root) < 2) return;
    const [first, second] = roots;
    ${order}
  },
});
`,
    });
    const each = (root: string) =>
      `for (const rule of rules) rule.run(...${root});`;
    const expected = await lintWith(
      calls(`${each("first")} ${each("second")}`),
      files,
    );
    const only = await lintWith(calls(each("first")), files);
    assert.ok(only.length > 0 && expected.length > 2 * only.length);
    const orders = {
      "a rule at a time":
        "walk.run(...first); walk.run(...second); for (const rule of rules) { rule.run(...first); rule.run(...second); }",
      "the walk of the first root only": `walk.run(...first); ${each("second")} ${each("first")}`,
      "the walk of the second root between": `walk.run(...first); walk.run(...second); ${each("first")} ${each("second")}`,
    };
    await Promise.all(
      Object.entries(orders).map(([name, order]) =>
        t.test(name, async () => {
          assert.deepEqual(await lintWith(calls(order), files), expected);
        }),
      ),
    );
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
    assert.deepEqual(await run("throw_"), {
      failed: ["rules/throws"],
      found: [
        ...all("before", "first", "last", "nests", "throws"),
        ...all("throw_", "first", "last", "nests"),
        ...all("after", "first", "last", "nests", "throws"),
      ],
    });
    // Biome ends the call, so the walk fails too and the rule stops where it failed.
    assert.deepEqual(await run("nest"), {
      failed: ["rules", "rules/nests"],
      found: [
        ...all("before", "first", "last", "nests", "throws"),
        ...all("nest", "first", "last", "throws"),
        ...all("after", "first", "last", "throws"),
      ],
    });
  });
});
