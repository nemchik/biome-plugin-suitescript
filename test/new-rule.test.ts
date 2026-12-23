import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";
import { MARKER, scaffold } from "../scripts/new-rule.ts";
import { collect } from "../scripts/rule-registry.ts";

const root = fileURLToPath(new URL("../", import.meta.url));
const temporary: string[] = [];

/** The scaffold points to the severity and preset policy instead of repeating it. */
const POLICY = /docs\/rule-priority\.md, "Severity and presets"/;

/** A throwaway repository with one existing rule, so the real one is never touched. */
function sandbox(): string {
  const dir = mkdtempSync(join(tmpdir(), "bps-new-rule-"));
  temporary.push(dir);
  mkdirSync(join(dir, "scripts/rules"), { recursive: true });
  cpSync(join(root, "scripts/sources.ts"), join(dir, "scripts/sources.ts"));
  mkdirSync(join(dir, "src/rules"), { recursive: true });
  mkdirSync(join(dir, "test/fixtures"), { recursive: true });
  writeFileSync(join(dir, "src/rules/noExistingRule.ts"), "");
  writeFileSync(
    join(dir, "scripts/rules/noExistingRule.ts"),
    'export default { description: "d", sources: [], preset: "strict" };\n',
  );
  return dir;
}

/** Every file under `dir` with its contents, to show what a scaffold changed. */
function snapshot(dir: string): Record<string, string> {
  const files: Record<string, string> = {};
  for (const entry of readdirSync(dir, {
    recursive: true,
    withFileTypes: true,
  })) {
    if (!entry.isFile()) continue;
    const path = join(entry.parentPath, entry.name);
    files[path.slice(dir.length + 1).replace(/\\/g, "/")] = readFileSync(
      path,
      "utf8",
    );
  }
  return files;
}

after(() => {
  for (const dir of temporary) rmSync(dir, { force: true, recursive: true });
});

test("a TypeScript rule gets a rule file, a fixture and a data file, all marked, and no other file changes", async () => {
  const dir = sandbox();
  const before = snapshot(dir);
  const result = scaffold({ name: "noScaffoldSample", root: dir, tier: 3 });
  assert.deepEqual(
    result.created.map((f) => f.replace(/\\/g, "/")),
    [
      "src/rules/noScaffoldSample.ts",
      "test/fixtures/noScaffoldSample.js",
      "scripts/rules/noScaffoldSample.ts",
    ],
  );
  const later = snapshot(dir);
  for (const [path, text] of Object.entries(before)) {
    assert.equal(later[path], text, `${path} is unchanged`);
  }
  assert.deepEqual(
    Object.keys(later)
      .filter((path) => !(path in before))
      .sort(),
    [
      "scripts/rules/noScaffoldSample.ts",
      "src/rules/noScaffoldSample.ts",
      "test/fixtures/noScaffoldSample.js",
    ],
  );

  const rule = readFileSync(join(dir, "src/rules/noScaffoldSample.ts"), "utf8");
  assert.match(rule, /export const noScaffoldSample = defineRule\(/);
  assert.match(rule, /quote the source verbatim/);
  assert.match(rule, /severity and preset\. .* say here why/);
  assert.match(rule, /cite its results page/);
  assert.match(
    rule,
    /tier is already in scripts\/rules\/noScaffoldSample\.ts: confirm it there/,
  );
  assert.doesNotMatch(rule, /Tier \d/, "only the data file holds the tier");
  assert.match(rule, POLICY);
  assert.ok(rule.includes(MARKER));
  assert.ok(
    readFileSync(
      join(dir, "test/fixtures/noScaffoldSample.js"),
      "utf8",
    ).includes(MARKER),
  );

  const data = readFileSync(
    join(dir, "scripts/rules/noScaffoldSample.ts"),
    "utf8",
  );
  assert.match(data, POLICY);
  const registry = await collect({
    dataDir: join(dir, "scripts/rules"),
    rulesDir: join(dir, "src/rules"),
  });
  const info = registry.RULES.noScaffoldSample;
  assert.equal(info?.sources[0]?.tier, 3);
  assert.ok(info?.description.includes(MARKER));
  assert.ok(info?.optIn?.includes(MARKER), "the preset is a marked decision");
  assert.deepEqual(
    registry.CASES.filter(([name]) => name === "noScaffoldSample"),
    [["noScaffoldSample", "noScaffoldSample.js", 1]],
  );
});

test("--grit starts a GritQL rule and points to the preset policy too", () => {
  const dir = sandbox();
  const result = scaffold({
    grit: true,
    name: "noScaffoldGritSample",
    root: dir,
    tier: 5,
  });
  assert.equal(
    result.created[0]?.replace(/\\/g, "/"),
    "src/rules/noScaffoldGritSample.grit",
  );
  const rule = readFileSync(
    join(dir, "src/rules/noScaffoldGritSample.grit"),
    "utf8",
  );
  assert.match(
    rule,
    /^engine biome\(1\.0\)\r?\nlanguage js\(typescript, jsx\)/,
  );
  assert.match(rule, /quote the source verbatim/);
  assert.doesNotMatch(rule, /Tier \d/, "only the data file holds the tier");
  assert.match(
    readFileSync(join(dir, "scripts/rules/noScaffoldGritSample.ts"), "utf8"),
    /tier: 5,/,
  );
  assert.match(rule, POLICY);
  assert.ok(rule.includes("register_diagnostic("));
  assert.ok(!existsSync(join(dir, "src/rules/noScaffoldGritSample.ts")));
});

test("it refuses a rule that already exists, as a rule or a data file, and changes nothing", () => {
  const dir = sandbox();
  const before = snapshot(dir);
  assert.throws(
    () => scaffold({ name: "noExistingRule", root: dir, tier: 3 }),
    /already exists/,
  );
  writeFileSync(join(dir, "scripts/rules/noOrphanData.ts"), "");
  assert.throws(
    () => scaffold({ name: "noOrphanData", root: dir, tier: 1 }),
    /scripts\/rules\/noOrphanData\.ts already exists/,
  );
  rmSync(join(dir, "scripts/rules/noOrphanData.ts"));
  assert.deepEqual(snapshot(dir), before);
});

test("it refuses a bad tier or a name that is not camelCase of two words", () => {
  const dir = sandbox();
  for (const tier of [0, 6, 2.5, Number.NaN]) {
    assert.throws(
      () => scaffold({ name: "noScaffoldSample", root: dir, tier }),
      /--tier must be 1 to 5/,
    );
  }
  for (const name of ["foo", "no-foo-bar", "NoFooBar", "no_foo"]) {
    assert.throws(() => scaffold({ name, root: dir, tier: 3 }), /camelCase/);
  }
  assert.deepEqual(readdirSync(join(dir, "test/fixtures")), []);
});

test("the command line exits with 2 and a usage message, without writing anything", () => {
  const run = (...args: string[]) =>
    spawnSync(process.execPath, [join(root, "scripts/new-rule.ts"), ...args], {
      encoding: "utf8",
    });
  const noTier = run("noScaffoldSample");
  assert.equal(noTier.status, 2);
  assert.match(noTier.stderr, /Usage: npm run new-rule/);
  const badTier = run("noScaffoldSample", "--tier", "9");
  assert.equal(badTier.status, 2);
  assert.match(badTier.stderr, /--tier must be 1 to 5/);
  assert.ok(!existsSync(join(root, "src/rules/noScaffoldSample.ts")));
});

test("no scaffold placeholder is left in the repository (decide each TODO(new-rule))", () => {
  const left: string[] = [];
  const scan = (dir: string) => {
    for (const entry of readdirSync(join(root, dir), { withFileTypes: true })) {
      const path = `${dir}/${entry.name}`;
      if (entry.isDirectory()) scan(path);
      else if (readFileSync(join(root, path), "utf8").includes(MARKER))
        left.push(path);
    }
  };
  for (const dir of ["src/rules", "test/fixtures", "scripts/rules"]) scan(dir);
  assert.deepEqual(left, []);
});
