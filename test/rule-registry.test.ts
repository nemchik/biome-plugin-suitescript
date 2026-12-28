import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";
import { collect } from "../scripts/rule-registry.ts";

const temporary: string[] = [];
after(() => {
  for (const dir of temporary) rmSync(dir, { force: true, recursive: true });
});

/**
 * A rules folder and a data folder holding the given files. A rule's text is empty unless
 * `texts` gives it.
 */
function folders(
  rules: string[],
  data: Record<string, string>,
  texts: Record<string, string> = {},
) {
  const root = mkdtempSync(join(tmpdir(), "bps-registry-"));
  temporary.push(root);
  const rulesDir = join(root, "src", "rules");
  const dataDir = join(root, "scripts", "rules");
  mkdirSync(rulesDir, { recursive: true });
  mkdirSync(dataDir, { recursive: true });
  for (const file of rules) {
    writeFileSync(join(rulesDir, file), texts[file] ?? "");
  }
  for (const [name, body] of Object.entries(data)) {
    writeFileSync(join(dataDir, `${name}.ts`), `export default ${body};\n`);
  }
  return { dataDir, rulesDir };
}

const entry = (preset: string, extra = "") =>
  `{ description: "d", sources: [], preset: ${preset}${extra} }`;

test("each preset holds the rules whose smallest preset it contains", async () => {
  const registry = await collect(
    folders(["noA.ts", "noB.ts", "noC.ts", "noD.ts"], {
      noA: entry('"minimal"'),
      noB: entry('"recommended"'),
      noC: entry('"strict"'),
      noD: entry('{ optIn: "it guesses" }'),
    }),
  );
  assert.deepEqual(registry.PRESETS, {
    minimal: ["noA"],
    recommended: ["noA", "noB"],
    strict: ["noA", "noB", "noC"],
  });
  assert.equal(registry.RULES.noD?.optIn, "it guesses");
  assert.equal(registry.RULES.noA?.optIn, undefined);
});

test("cases, examples and the per-rule lists are keyed by rule", async () => {
  const registry = await collect(
    folders(["noA.ts", "noB.ts", "noC.ts"], {
      noA: entry(
        '"strict"',
        ', cases: [["a.js", 0], ["b.js", 2], ["c.js", 1]], verifications: ["v1"], tierZero: ["0005-x"], unconfirmed: ["u1"]',
      ),
      noB: entry('"strict"', ', cases: [["a.js", 1]], example: "other.js"'),
      noC: entry('"strict"'),
    }),
  );
  assert.deepEqual(registry.CASES, [
    ["noA", "a.js", 0],
    ["noA", "b.js", 2],
    ["noA", "c.js", 1],
    ["noB", "a.js", 1],
  ]);
  assert.deepEqual(registry.EXAMPLES, { noA: "b.js", noB: "other.js" });
  assert.deepEqual(registry.VERIFICATIONS, { noA: ["v1"] });
  assert.deepEqual(registry.TIER_ZERO, { noA: ["0005-x"] });
  assert.deepEqual(registry.UNCONFIRMED, { noA: ["u1"] });
});

/** A rule in one file. Node cannot load Biome's runtime, so only its data may be run. */
const oneFile = (data: string) =>
  [
    'import { ast } from "@biomejs/runtime/plugin";',
    `import { opinion, type RuleData } from "${new URL("../scripts/sources.ts", import.meta.url).href}";`,
    'import { helper } from "../lib/missing.ts";',
    "",
    "// The evidence.",
    'export const noB = helper(ast("JS_MODULE"));',
    "",
    `export default ${data} satisfies RuleData;`,
    "",
  ].join("\n");

test("a rule's own file can hold its data, beside rules with a data file", async () => {
  const data = `{
    cases: [["b.js", 2]],
    description: "in the rule",
    preset: "minimal",
    sources: [opinion("ours")],
    verifications: ["v1"],
  }`;
  const registry = await collect(
    folders(
      ["noA.ts", "noB.ts"],
      { noA: entry('"strict"', ', cases: [["a.js", 1]]') },
      { "noB.ts": oneFile(data) },
    ),
  );
  assert.equal(registry.RULES.noB?.description, "in the rule");
  assert.deepEqual(
    registry.RULES.noB?.sources.map(({ label, tier }) => [label, tier]),
    [["ours", 4]],
  );
  assert.deepEqual(registry.CASES, [
    ["noA", "a.js", 1],
    ["noB", "b.js", 2],
  ]);
  assert.deepEqual(registry.PRESETS.strict, ["noA", "noB"]);
  assert.deepEqual(registry.VERIFICATIONS, { noB: ["v1"] });
});

test("a rule with its data in both places, or in neither, fails and names the files", async () => {
  await assert.rejects(
    collect(
      folders(
        ["noB.ts"],
        { noB: entry('"strict"') },
        { "noB.ts": oneFile(entry('"strict"')) },
      ),
    ),
    /noB has its data twice, in src\/rules\/noB\.ts and in scripts\/rules\/noB\.ts: remove scripts\/rules\/noB\.ts/,
  );
  await assert.rejects(
    collect(folders(["noA.ts", "noB.ts"], { noA: entry('"strict"') })),
    /noB has no data: end src\/rules\/noB\.ts with .*, or add scripts\/rules\/noB\.ts/,
  );
});

test("a mistake in the data is reported for the file that holds it", async () => {
  await assert.rejects(
    collect(
      folders(["noB.ts"], {}, { "noB.ts": oneFile(entry('"recomended"')) }),
    ),
    /noB has an unknown preset "recomended" in src\/rules\/noB\.ts/,
  );
});

test("a data file without a rule fails by name", async () => {
  await assert.rejects(
    collect(
      folders(["noA.ts"], {
        noA: entry('"strict"'),
        noGhost: entry('"strict"'),
      }),
    ),
    /noGhost has a data file but no rule/,
  );
});

test("an opt-in rule needs a reason", async () => {
  for (const reason of ['""', '"   "']) {
    await assert.rejects(
      collect(folders(["noA.ts"], { noA: entry(`{ optIn: ${reason} }`) })),
      /noA is opt-in without a reason/,
    );
  }
});

test("a missing or unknown preset, or a data file with no default export, fails by name", async () => {
  await assert.rejects(
    collect(folders(["noA.ts"], { noA: entry('"recomended"') })),
    /noA has an unknown preset "recomended"/,
  );
  for (const missing of [
    '{ description: "d", sources: [] }',
    '{ description: "d", sources: [], preset: null }',
  ]) {
    await assert.rejects(
      collect(folders(["noA.ts"], { noA: missing })),
      /noA has no preset/,
    );
  }
  const dirs = folders(["noA.ts"], {});
  writeFileSync(
    join(dirs.dataDir, "noA.ts"),
    'export const data = { description: "d" };\n',
  );
  await assert.rejects(collect(dirs), /noA's data file has no default export/);
});

test("a split rule names the rule it was split from, which must exist", async () => {
  const registry = await collect(
    folders(["noA.ts", "noAInScript.ts"], {
      noA: entry('"recommended"'),
      noAInScript: entry('"minimal"', ', splitFrom: "noA"'),
    }),
  );
  assert.deepEqual(registry.SPLITS, [["noA", "noAInScript"]]);
  for (const from of ['"noB"', '"noAInScript"']) {
    await assert.rejects(
      collect(
        folders(["noA.ts", "noAInScript.ts"], {
          noA: entry('"recommended"'),
          noAInScript: entry('"minimal"', `, splitFrom: ${from}`),
        }),
      ),
      /noAInScript is split from "(noB|noAInScript)", which is not another rule/,
    );
  }
});
