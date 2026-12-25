// The check that dist/ was built from the sources beside it (scripts/built.ts), which
// `lint()` and `npm run docs` make before they read this checkout's dist/.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  utimesSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { type TestContext, test } from "node:test";
import { fileURLToPath } from "node:url";
import { buildProblem } from "../scripts/built.ts";

/** A package folder with these files, each modified at the given time in seconds. */
function packageWith(t: TestContext, files: Record<string, number>): string {
  const dir = mkdtempSync(join(tmpdir(), "bps-built-"));
  t.after(() => rmSync(dir, { force: true, recursive: true }));
  for (const [name, time] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, name)), { recursive: true });
    writeFileSync(join(dir, name), "");
    utimesSync(join(dir, name), time, time);
  }
  return dir;
}

/** The bundles a finished build has, one per preset, all built at the given time. */
const bundles = (time: number) => ({
  "dist/bundles/minimal.js": time,
  "dist/bundles/recommended.js": time,
  "dist/bundles/strict.js": time,
});

test("a build newer than every source is not stale", (t) => {
  const dir = packageWith(t, {
    ...bundles(210),
    "dist/rules/noFoo.js": 200,
    "scripts/rules/noFoo.ts": 150,
    "src/lib/ast.ts": 100,
    "src/rules/noFoo.ts": 200,
  });
  assert.equal(buildProblem(dir), undefined);
});

test("a package without dist/ says to build", (t) => {
  const dir = packageWith(t, { "src/rules/noFoo.ts": 100 });
  assert.match(buildProblem(dir) ?? "", /dist\/ is missing.*npm run build/);
});

test("a build that stopped before every preset's bundle was written is not finished", (t) => {
  const files = { "dist/rules/noFoo.js": 200, "src/rules/noFoo.ts": 100 };
  const failed = packageWith(t, files);
  assert.match(
    buildProblem(failed) ?? "",
    /dist\/bundles\/minimal\.js is missing.*npm run build/,
  );
  const partly = packageWith(t, { ...files, ...bundles(200) });
  rmSync(join(partly, "dist/bundles/strict.js"));
  assert.match(
    buildProblem(partly) ?? "",
    /dist\/bundles\/strict\.js is missing/,
  );
});

test("one built file older than one source makes the build stale, and the source is named", (t) => {
  const dir = packageWith(t, {
    ...bundles(400),
    "dist/lib/ast.js": 200,
    "dist/rules/noFoo.js": 400,
    "src/lib/ast.ts": 300,
    "src/rules/noFoo.ts": 100,
  });
  assert.match(
    buildProblem(dir) ?? "",
    /dist\/ is older than src\/lib\/ast\.ts:.*npm run build/,
  );
});

// The build reads a rule's preset from its data file, and the native rules from a script.
for (const source of [
  "scripts/rules/noFoo.ts",
  "scripts/native-rules.ts",
  "tsconfig.build.json",
]) {
  test(`an edited ${source} makes the build stale`, (t) => {
    const dir = packageWith(t, {
      ...bundles(200),
      "src/rules/noFoo.ts": 100,
      [source]: 300,
    });
    assert.ok(buildProblem(dir)?.includes(`older than ${source}:`));
  });
}

test("a script the build does not run does not make it stale", (t) => {
  const dir = packageWith(t, {
    ...bundles(200),
    "scripts/rule-docs.ts": 300,
    "src/rules/noFoo.ts": 100,
  });
  assert.equal(buildProblem(dir), undefined);
});

test("a GritQL source counts, and its copy in dist/, which may keep the source's time, does not", (t) => {
  const files = {
    ...bundles(200),
    "dist/rules/noBar.grit": 100,
    "src/rules/noFoo.ts": 150,
  };
  const built = packageWith(t, { ...files, "src/rules/noBar.grit": 100 });
  assert.equal(buildProblem(built), undefined);
  const edited = packageWith(t, { ...files, "src/rules/noBar.grit": 300 });
  assert.match(
    buildProblem(edited) ?? "",
    /older than src\/rules\/noBar\.grit/,
  );
});

test("lint() and npm run docs stop on a stale build, and docs keeps the pages", (t) => {
  // A copy of the scripts, whose checkout is then the folder with the old build.
  const dir = packageWith(t, {
    "biome-manifest.json": 100,
    ...bundles(100),
    "docs/rules/noFoo.md": 100,
    "package.json": 100,
    "test/fixtures/bad.js": 100,
  });
  writeFileSync(join(dir, "package.json"), '{ "type": "module" }');
  for (const name of ["scripts", "src"]) {
    const from = fileURLToPath(new URL(`../${name}`, import.meta.url));
    cpSync(from, join(dir, name), { recursive: true });
  }
  const run = (...args: string[]) =>
    spawnSync(process.execPath, args, { cwd: dir, encoding: "utf8" });

  const linted = run(
    "--input-type=module",
    "--eval",
    'import { lint } from "./scripts/diagnostics.ts"; await lint([], "bad.js");',
  );
  assert.notEqual(linted.status, 0);
  assert.match(
    linted.stderr,
    /dist\/ is older than (src|scripts)\/.*npm run build/,
  );

  const docs = run("scripts/rule-docs.ts");
  assert.notEqual(docs.status, 0);
  assert.match(
    docs.stderr,
    /dist\/ is older than (src|scripts)\/.*npm run build/,
  );
  assert.ok(existsSync(join(dir, "docs/rules/noFoo.md")));
});
