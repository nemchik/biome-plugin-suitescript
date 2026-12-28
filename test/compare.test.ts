// `npm run compare` (scripts/compare.ts): the comparison, on tiny packages linted by
// Biome, and the temporary worktree, in a throwaway repository. No test builds the real
// base: that takes minutes, and CI's checkout has no other commit to build.
import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { once } from "node:events";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, describe, test } from "node:test";
import { pathToFileURL } from "node:url";
import {
  compare,
  type Difference,
  parseArguments,
  report,
  withWorktree,
} from "../scripts/compare.ts";
import type { Diagnostic } from "../scripts/diagnostics.ts";

const temporary: string[] = [];
after(() => {
  for (const dir of temporary) rmSync(dir, { force: true, recursive: true });
});

function folder(files: Record<string, string>): string {
  const dir = realpathSync.native(mkdtempSync(join(tmpdir(), "bps-test-")));
  temporary.push(dir);
  for (const [name, text] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, name)), { recursive: true });
    writeFileSync(join(dir, name), text);
  }
  return dir;
}

/** What a rule of a tiny package reports: this message on each call of `callee`. */
type Reports = [callee: string, message: string, severity?: string];

/** A built package with these rules, and one preset, `strict`, holding those not opt-in. */
function builtPackage(
  rules: Record<string, Reports>,
  optIn: string[] = [],
): string {
  const names = Object.keys(rules);
  const files: Record<string, string> = {
    "biome-manifest.json": JSON.stringify({
      configs: [{ strict: "./configs/strict.json" }],
      plugins: {
        presets: { strict: names.filter((name) => !optIn.includes(name)) },
        rules: names.map((name) => ({ [name]: `./dist/${name}.js` })),
      },
      version: 1,
    }),
    "configs/strict.json": JSON.stringify({
      linter: { rules: { preset: "none" } },
      plugins: ["biome-plugin-suitescript/presets/strict"],
    }),
    "package.json": JSON.stringify({
      exports: { biome: "./biome-manifest.json" },
      name: "biome-plugin-suitescript",
      version: "0.0.0",
    }),
  };
  for (const [name, [callee, message, severity = "warning"]] of Object.entries(
    rules,
  )) {
    files[`dist/${name}.js`] =
      `import { ast, defineRule, registerDiagnostic } from "@biomejs/runtime/plugin";
export const ${name} = defineRule({
  query: ast("JS_CALL_EXPRESSION"),
  run(node) {
    if (node.text.startsWith("${callee}(")) registerDiagnostic(node, "${severity}", ${JSON.stringify(message)});
  },
});
`;
  }
  return folder(files);
}

// It calls log.debug on line 2, log.error on line 3 and log.audit on line 4.
const FIXTURES = ["bad.js"];

/** Each difference as text: the runs that show it, the place, before and after. */
const differences = async (
  base: string,
  head: string,
  renames: Record<string, string> = {},
) => {
  const found = await compare({
    base,
    fixtures: FIXTURES,
    head,
    renames: new Map(Object.entries(renames)),
  });
  return asText(found.differences);
};
const asText = (found: Difference[]) =>
  found.map(
    (d) =>
      `${d.runs.join("+")} line ${(d.after ?? d.before)?.line} ${shown(d.before)} => ${shown(d.after)}`,
  );
const shown = (d: Diagnostic | undefined) =>
  d ? `${d.severity}: ${d.message}` : "nothing";

describe("compare", { concurrency: true }, () => {
  test("two builds that report the same have no differences", async () => {
    const rules = { noAudit: ["log.audit", "No audit."] } satisfies Record<
      string,
      Reports
    >;
    assert.deepEqual(
      await differences(builtPackage(rules), builtPackage(rules)),
      [],
    );
  });

  test("a changed message or severity is one difference, naming the rule and each config that shows it", async () => {
    const base = builtPackage(
      {
        noAudit: ["log.audit", "No audit."],
        noDebug: ["log.debug", "No debug."],
      },
      ["noDebug"],
    );
    const head = builtPackage(
      {
        noAudit: ["log.audit", "Avoid audit."],
        noDebug: ["log.debug", "No debug.", "error"],
      },
      ["noDebug"],
    );
    assert.deepEqual(await differences(base, head), [
      "noDebug line 2 warning: No debug. => error: No debug.",
      "noAudit+configs/strict line 4 warning: No audit. => warning: Avoid audit.",
    ]);
  });

  test("a renamed rule is compared with its old name", async () => {
    const base = builtPackage({ auditRule: ["log.audit", "No audit."] });
    const same = builtPackage({ noAudit: ["log.audit", "No audit."] });
    const changed = builtPackage({ noAudit: ["log.debug", "No audit."] });
    const renames = { noAudit: "auditRule" };
    assert.deepEqual(await differences(base, same, renames), []);
    assert.deepEqual(await differences(base, changed, renames), [
      "noAudit+configs/strict line 2 nothing => warning: No audit.",
      "noAudit+configs/strict line 4 warning: No audit. => nothing",
    ]);
  });

  test("a rename that hides a rule or names none is refused", async () => {
    const base = builtPackage({
      auditRule: ["log.audit", "No audit."],
      noOther: ["log.debug", "No debug."],
    });
    const same = builtPackage({
      noAudit: ["log.audit", "No audit."],
      noOther: ["log.debug", "No debug."],
    });
    await assert.rejects(
      differences(base, same, { noOther: "auditRule" }),
      /auditRule=noOther: the base already has a rule noOther/,
    );
    await assert.rejects(
      differences(base, same, { noAudit: "noTypo" }),
      /noTypo=noAudit: the base has no rule noTypo/,
    );
    await assert.rejects(
      differences(base, same, { noTypo: "auditRule" }),
      /auditRule=noTypo: the working tree has no rule noTypo/,
    );
  });

  test("a rule on one side only is named, and all it reports is a difference", async () => {
    const found = await compare({
      base: builtPackage({ noAudit: ["log.audit", "No audit."] }),
      fixtures: FIXTURES,
      head: builtPackage({ noDebug: ["log.debug", "No debug."] }),
    });
    assert.deepEqual(found.added, ["noDebug"]);
    assert.deepEqual(found.deleted, ["noAudit"]);
    assert.deepEqual(asText(found.differences), [
      "noDebug+configs/strict line 2 nothing => warning: No debug.",
      "noAudit+configs/strict line 4 warning: No audit. => nothing",
    ]);
  });

  test("a rule moved into a preset is a difference in the config only", async () => {
    const rules = {
      noAudit: ["log.audit", "No audit."],
      noDebug: ["log.debug", "No debug."],
    } satisfies Record<string, Reports>;
    assert.deepEqual(
      await differences(builtPackage(rules, ["noAudit"]), builtPackage(rules)),
      ["configs/strict line 4 nothing => warning: No audit."],
    );
  });

  test("two rules that change on one line keep their own difference in a config", async () => {
    const base = builtPackage({
      noAudit: ["log.audit", "B"],
      noCall: ["log.audit", "A"],
    });
    const head = builtPackage({
      noAudit: ["log.audit", "C"],
      noCall: ["log.nothing", "A"],
    });
    assert.deepEqual(await differences(base, head), [
      "noAudit+configs/strict line 4 warning: B => warning: C",
      "noCall+configs/strict line 4 warning: A => nothing",
    ]);
  });

  test("a rule that leaves a preset and one that joins it are not one changed finding", async () => {
    const rules = {
      noAudit: ["log.audit", "A"],
      noCall: ["log.audit", "B"],
    } satisfies Record<string, Reports>;
    assert.deepEqual(
      await differences(
        builtPackage(rules, ["noCall"]),
        builtPackage(rules, ["noAudit"]),
      ),
      [
        "configs/strict line 4 warning: A => nothing",
        "configs/strict line 4 nothing => warning: B",
      ],
    );
  });

  test("a rule Biome cannot run fails the comparison instead of reading as no difference", async () => {
    const good = builtPackage({ noAudit: ["log.audit", "No audit."] });
    const broken = builtPackage({ noAudit: ["log.audit", "No audit."] });
    rmSync(join(broken, "dist/noAudit.js"));
    await assert.rejects(differences(good, broken), /Biome wrote no report/);
    await assert.rejects(differences(broken, broken), /Biome wrote no report/);
  });
});

test("the report is a Markdown table, with each message as code", () => {
  const d = (rest: Partial<Diagnostic>): Diagnostic => ({
    category: "plugin",
    column: 3,
    file: "a.js",
    line: 7,
    message: "Set @NScriptType.",
    severity: "warning",
    ...rest,
  });
  assert.equal(
    report({
      added: ["noNew"],
      configs: ["configs/strict"],
      deleted: ["noOld"],
      differences: [
        { after: d({ message: "Use `a | b`." }), before: d({}), runs: ["noX"] },
        {
          after: d({ column: 5 }),
          before: d({}),
          runs: ["noX", "configs/strict"],
        },
        {
          before: d({ category: "lint/style/useConst", severity: "error" }),
          runs: ["configs/strict"],
        },
      ],
      rules: ["noX", "noNew", "noOld"],
    }),
    `Rules alone: 3. Configs: 1. Differences: 3.

Only in the working tree: noNew.

Only in the base: noOld.

| Rule or config | Fixture | Line | Before | After |
| --- | --- | --- | --- | --- |
| noX | a.js | 7 | \`warning: Set @NScriptType.\` | \`\` warning: Use \`a \\| b\`. \`\` |
| noX, configs/strict | a.js | 7 | \`warning: Set @NScriptType. (column 3)\` | \`warning: Set @NScriptType. (column 5)\` |
| configs/strict | a.js | 7 | \`lint/style/useConst error: Set @NScriptType.\` | nothing |`,
  );
});

test("the command takes a base and old=new pairs in any order, and origin/main by default", () => {
  assert.deepEqual(parseArguments([]), {
    base: "origin/main",
    renames: new Map(),
  });
  assert.deepEqual(parseArguments(["oldA=newA", "v1.1.1", "oldB=newB"]), {
    base: "v1.1.1",
    renames: new Map([
      ["newA", "oldA"],
      ["newB", "oldB"],
    ]),
  });
  for (const args of [["main", "v1"], ["--rename"], ["old=new,older=newer"]]) {
    assert.throws(() => parseArguments(args), /Usage: npm run compare/);
  }
});

test("two old names for one new name are refused", () => {
  assert.throws(
    () => parseArguments(["a=new", "b=new"]),
    /b=new: new already has an old name/,
  );
});

/** A repository with one commit, whose hook fails without node_modules as lefthook's does. */
function repository(): string {
  const dir = folder({
    ".gitignore": "node_modules\n",
    "committed.txt": "committed",
    "node_modules/installed.txt": "installed",
  });
  const git = (...args: string[]) => execFileSync("git", args, { cwd: dir });
  git("init", "--quiet");
  git("add", ".");
  git(
    ...["-c", "user.name=Test", "-c", "user.email=test@example.invalid"],
    ...["-c", "commit.gpgsign=false", "commit", "--quiet", "-m", "one"],
  );
  writeFileSync(
    join(dir, ".git/hooks/post-checkout"),
    '#!/bin/sh\n[ "$LEFTHOOK" = 0 ] || exit 1\n',
    { mode: 0o755 },
  );
  return dir;
}

/** Asserts nothing of a worktree is left, and the repository's own files are. */
function assertRemoved(dir: string, worktree: string) {
  assert.equal(existsSync(dirname(worktree)), false);
  const list = execFileSync("git", ["worktree", "list", "--porcelain"], {
    cwd: dir,
    encoding: "utf8",
  });
  assert.equal(list.match(/^worktree /gm)?.length, 1, list);
  assert.ok(existsSync(join(dir, "node_modules/installed.txt")));
}

test("the temporary worktree holds the commit and node_modules, and is removed after use and after a failure", async () => {
  const dir = repository();
  let worktree = "";
  const use = async (path: string) => {
    worktree = path;
    assert.ok(existsSync(join(path, "committed.txt")));
    assert.ok(existsSync(join(path, "node_modules/installed.txt")));
    writeFileSync(join(path, "built.txt"), "built");
    return "result";
  };
  assert.equal(await withWorktree(dir, "HEAD", use), "result");
  assertRemoved(dir, worktree);
  await assert.rejects(
    withWorktree(dir, "HEAD", async (path) => {
      await use(path);
      throw new Error("the build failed");
    }),
    /the build failed/,
  );
  assertRemoved(dir, worktree);
});

test("a worktree that a failing hook leaves registered is removed", async () => {
  const dir = repository();
  writeFileSync(join(dir, ".git/hooks/post-checkout"), "#!/bin/sh\nexit 1\n");
  await assert.rejects(
    withWorktree(dir, "HEAD", async () => assert.fail("must not run")),
    /worktree add/,
  );
  const list = execFileSync("git", ["worktree", "list"], {
    cwd: dir,
    encoding: "utf8",
  });
  assert.equal(list.trim().split("\n").length, 1, list);
});

test("the temporary worktree is removed when the command is interrupted", async () => {
  const dir = repository();
  const script = pathToFileURL(
    join(import.meta.dirname, "../scripts/compare.ts"),
  );
  // Windows has no signals: process.kill ends a process there with no handler run, so the
  // child raises its own SIGINT, as Node does for a Ctrl+C in the console.
  const windows = process.platform === "win32";
  const child = spawn(
    process.execPath,
    [
      "--input-type=module",
      "--eval",
      `import { withWorktree } from "${script}";
      await withWorktree(process.cwd(), "HEAD", (path) => {
        console.log(path);
        if (${windows}) setTimeout(() => process.emit("SIGINT", "SIGINT"), 100);
        return new Promise(() => setInterval(() => {}, 1000));
      });`,
    ],
    { cwd: dir, stdio: ["ignore", "pipe", "inherit"] },
  );
  const exited = once(child, "exit");
  const [worktree] = await once(child.stdout, "data");
  if (!windows) child.kill("SIGINT");
  assert.deepEqual(await exited, [130, null]);
  assertRemoved(dir, String(worktree).trim());
});
