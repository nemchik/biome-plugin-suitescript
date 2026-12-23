// What the published configs do with Biome's own rules (ADR 0018, docs/rule-priority.md
// "Native Biome rules"). Which rules are nursery and which Biome recommends come from the
// installed Biome, so a Biome update that moves a rule fails here.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import { lint } from "../scripts/diagnostics.ts";
import { CASES } from "../scripts/rule-sources.ts";
import { PRESET_NAMES } from "../scripts/sources.ts";
import { nativeRules } from "./helpers.ts";

type Level = string | { level: string; options?: object };

/** A config's `linter.rules`: the preset it starts from, and each rule it sets. */
function configured(name: string) {
  const { linter } = JSON.parse(
    readFileSync(new URL(`../configs/${name}.json`, import.meta.url), "utf8"),
  ) as {
    linter: { rules: Record<string, string | Record<string, Level>> };
  };
  const { preset, ...groups } = linter.rules;
  const rules = Object.entries(groups).flatMap(([group, set]) => {
    // A level for a whole group would turn rules off without naming them.
    assert.ok(typeof set === "object", `configs/${name} sets all of ${group}`);
    return Object.entries(set).map(([rule, value]) => ({
      group,
      level: typeof value === "string" ? value : value.level,
      rule,
    }));
  });
  return { preset, rules };
}

const biome = fileURLToPath(
  new URL("../node_modules/@biomejs/biome/bin/biome", import.meta.url),
);

/** Whether Biome recommends a rule, as `biome explain` says. */
const recommends = (rule: string) =>
  /^- This rule is recommended/m.test(
    execFileSync(process.execPath, [biome, "explain", rule], {
      encoding: "utf8",
    }),
  );

test("no config names a nursery rule, or a rule in a group Biome does not have it in", () => {
  const native = nativeRules();
  assert.ok(native.nursery, "Biome's schema has no nursery group");
  for (const name of PRESET_NAMES) {
    assert.deepEqual(
      configured(name).rules.filter(
        ({ group, rule }) =>
          group === "nursery" || !native[group]?.includes(rule),
      ),
      [],
      `configs/${name}`,
    );
  }
});

test("only the minimal config turns off a rule Biome recommends", () => {
  // Both answers, so a changed `biome explain` fails here.
  assert.ok(recommends("noUnusedFunctionParameters"));
  assert.ok(!recommends("noShadow"));
  for (const name of PRESET_NAMES) {
    const { preset, rules } = configured(name);
    if (name === "minimal") {
      assert.equal(preset, "none");
      continue;
    }
    assert.equal(preset, "recommended", `configs/${name}`);
    assert.deepEqual(
      rules.filter(({ level, rule }) => level === "off" && recommends(rule)),
      [],
      `configs/${name}`,
    );
  }
});

// Every test at once: lint() bounds how many Biome processes run.
describe("concurrent", { concurrency: true }, () => {
  /** [line, severity, category] of everything a config reports on a fixture. */
  const reported = async (config: string, fixture: string) =>
    (await lint([], fixture, { extend: [config], pluginsOnly: false })).map(
      (d) => [d.line, d.severity, d.category],
    );

  test('a consumer who extends configs/strict can add Biome\'s `all` preset (README, "Use")', async () => {
    const fixtures = ["native-takeover.js", "native-secrets.js"];
    const on = (nativePreset?: "all") =>
      lint([], fixtures, {
        extend: ["strict"],
        nativePreset,
        pluginsOnly: false,
      });
    const [strict, withAll] = await Promise.all([on(), on("all")]);
    const optional = (found: typeof strict) =>
      found.filter((d) => d.category.endsWith("/noUselessCatchBinding"));
    assert.equal(optional(strict).length, 0);
    assert.equal(optional(withAll).length, 1);
    // What strict sets itself still holds: the plugin rules, which `all` does not switch off.
    assert.ok(strict.some((d) => d.category === "plugin"));
    const own = new Set(strict.map((d) => d.category));
    assert.deepEqual(
      withAll.filter((d) => own.has(d.category)),
      strict,
    );
  });

  for (const config of ["recommended", "strict"]) {
    test(`configs/${config} gives x instanceof Array, a shadowed name and an empty block one finding each`, async () => {
      assert.deepEqual(await reported(config, "native-takeover.js"), [
        [8, "warning", "lint/suspicious/useIsArray"],
        [12, "warning", "lint/suspicious/noShadow"],
        [17, "warning", "lint/suspicious/noEmptyBlockStatements"],
      ]);
    });

    test(`configs/${config} never reports a comment-only entry point and an empty block on one line`, async () => {
      const fixtures = CASES.filter(
        ([rule, , expected]) =>
          rule === "noCommentOnlyEntryPoints" && expected > 0,
      ).map(([, fixture]) => fixture);
      const found = await lint([], fixtures, {
        extend: [config],
        pluginsOnly: false,
      });
      const lines = (own: typeof found) =>
        own.map((d) => `${d.file}:${d.line}`);
      const commentOnly = lines(
        found.filter((d) => /holds only comments/.test(d.message)),
      );
      const empty = lines(
        found.filter((d) => d.category.endsWith("/noEmptyBlockStatements")),
      );
      assert.ok(commentOnly.length > 0);
      assert.ok(empty.length > 0);
      assert.deepEqual(
        commentOnly.filter((line) => empty.includes(line)),
        [],
      );
    });

    test(`configs/${config} gives a bare nlapi* call one finding`, async () => {
      const found = await reported(config, "noUntaggedSuiteScript1-define.js");
      assert.deepEqual(
        found.filter(([line]) => line === 4),
        [[4, "error", "lint/correctness/noUndeclaredVariables"]],
      );
    });

    test(`configs/${config} gives an untagged 1.0 file one plugin finding`, async () => {
      const found = await reported(
        config,
        "noSuiteScript1Api-untagged-client.js",
      );
      assert.deepEqual(
        found.filter(([, , category]) => category === "plugin"),
        [[5, "warning", "plugin"]],
      );
    });

    test(`configs/${config} reports a dependency nothing uses, unless its parameter starts with an underscore`, async () => {
      assert.deepEqual(await reported(config, "native-unused-parameter.js"), [
        [5, "warning", "lint/correctness/noUnusedFunctionParameters"],
      ]);
    });

    test(`configs/${config} gives an extra define callback parameter one finding`, async () => {
      // [plugin, native] findings by line, of the two rules that share the job.
      const byLine = async (fixture: string) => {
        const lines = new Map<number, [number, number]>();
        const found = await lint([], fixture, {
          extend: [config],
          pluginsOnly: false,
        });
        for (const { category, line, message } of found) {
          const plugin = message.startsWith("Excess module identifier");
          if (!plugin && !category.endsWith("/noUnusedFunctionParameters"))
            continue;
          const [ours, native] = lines.get(line) ?? [0, 0];
          lines.set(line, plugin ? [ours + 1, native] : [ours, native + 1]);
        }
        return [...lines];
      };
      const each = (from: number, to: number, counts: [number, number]) =>
        Array.from({ length: to - from + 1 }, (_, i) => [from + i, counts]);
      assert.deepEqual(
        await byLine("noExtraParams-used.js"),
        each(3, 18, [1, 0]),
      );
      assert.deepEqual(
        await byLine("noExtraParams-unused.js"),
        each(3, 12, [0, 1]),
      );
      assert.deepEqual(await byLine("noExtraParams-types.ts"), [
        ...each(2, 4, [1, 0]),
        ...each(5, 5, [0, 1]),
      ]);
      assert.deepEqual(await byLine("noExtraParams-skipped.js"), []);
    });

    test(`configs/${config} reports credentials, and some ordinary strings, at Biome's own severity and threshold`, async () => {
      const found = await reported(config, "native-secrets.js");
      // A plugin rule reports the NetSuite addresses for its own reason.
      assert.deepEqual(
        found.filter(([, , category]) => category !== "plugin"),
        [
          [7, "info", "lint/security/noSecrets"],
          [8, "info", "lint/security/noSecrets"],
          [10, "info", "lint/security/noSecrets"],
          [11, "info", "lint/security/noSecrets"],
          [12, "info", "lint/security/noSecrets"],
        ],
      );
    });
  }
});
