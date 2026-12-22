// Compares what every rule and every config reports on the test fixtures with what a base
// commit's build reports: `npm run compare -- [base] [old=new ...]`. CONTRIBUTING.md
// ("Evidence") says when a pull request needs it. It exits non-zero only when it could
// not compare: a difference is its output, not a failure.
//
// Both builds lint the working tree's fixtures with the working tree's Biome, so an
// edited fixture or an updated Biome never reads as a changed rule. A fixture that only
// the base has is not linted.
import { exec, execFileSync } from "node:child_process";
import {
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  unlinkSync,
} from "node:fs";
import { constants, tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { promisify } from "node:util";
import { type Diagnostic, lint } from "./diagnostics.ts";

const root = fileURLToPath(new URL("../", import.meta.url));

/** One finding the two builds do not both report. */
export interface Difference {
  /** Every run that shows it: a rule alone (`noFoo`) or a config (`configs/all`). */
  runs: string[];
  /** What the base reports, or undefined when it reports nothing there. */
  before?: Diagnostic | undefined;
  /** What the working tree reports on the same line. */
  after?: Diagnostic | undefined;
}

export interface Comparison {
  /** Every rule run alone and every config run, by name. */
  runs: string[];
  /** The rules and configs only the working tree has. All they report is a difference. */
  added: string[];
  /** The rules and configs only the base has. All they reported is a difference. */
  deleted: string[];
  differences: Difference[];
}

export interface CompareOptions {
  /** The folder of the base's built package. */
  base: string;
  /** The folder of the working tree's built package. */
  head: string;
  /** Names of files in test/fixtures. */
  fixtures: readonly string[];
  /** The old name of each renamed rule, by its new name. */
  renames?: ReadonlyMap<string, string>;
}

/** Lints the fixtures with each rule alone and with each config, from both builds. */
export async function compare({
  base,
  head,
  fixtures,
  renames = new Map(),
}: CompareOptions): Promise<Comparison> {
  const was = contents(base);
  const is = contents(head);
  for (const [name, old] of renames) {
    if (!was.rules.includes(old)) {
      throw new Error(`${old}=${name}: the base has no rule ${old}`);
    }
    if (!is.rules.includes(name)) {
      throw new Error(`${old}=${name}: the working tree has no rule ${name}`);
    }
  }

  const alone = (packageRoot: string, name: string) =>
    lint([`biome-plugin-suitescript/${name}`], fixtures, { packageRoot });
  const config = (packageRoot: string, name: string) =>
    lint([], fixtures, { extend: [name], packageRoot, pluginsOnly: false });
  // A rule or config that one side does not have reports nothing there.
  const nothing: Diagnostic[] = [];

  const oldNames = new Set(renames.values());
  const baseOnly = was.rules.filter(
    (name) => !is.rules.includes(name) && !oldNames.has(name),
  );
  const rules = [...is.rules, ...baseOnly].map((name) => {
    const old = renames.get(name) ?? name;
    return {
      after: is.rules.includes(name) && alone(head, name),
      before: was.rules.includes(old) && alone(base, old),
      run: name,
    };
  });
  const configs = [...new Set([...is.configs, ...was.configs])].map((name) => ({
    after: is.configs.includes(name) && config(head, name),
    before: was.configs.includes(name) && config(base, name),
    run: `configs/${name}`,
  }));
  const sides = [...rules, ...configs];
  const results = await Promise.all(
    sides.map(async ({ after, before, run }) => {
      const [b, a] = await Promise.all([before || nothing, after || nothing]);
      return { added: without(a, b), removed: without(b, a), run };
    }),
  );
  return {
    added: sides.filter((s) => !s.before).map((s) => s.run),
    deleted: sides.filter((s) => !s.after).map((s) => s.run),
    differences: merge(results, fixtures),
    runs: sides.map((s) => s.run),
  };
}

/** The rules and presets in a built package's manifest. Each preset has a config of its name. */
function contents(packageRoot: string): { rules: string[]; configs: string[] } {
  const { plugins } = JSON.parse(
    readFileSync(join(packageRoot, "biome-manifest.json"), "utf8"),
  ) as {
    plugins: { presets: object; rules: object[] };
  };
  return {
    configs: Object.keys(plugins.presets),
    rules: plugins.rules.flatMap((rule) => Object.keys(rule)),
  };
}

const same = (a: Diagnostic | undefined, b: Diagnostic | undefined) =>
  a?.file === b?.file &&
  a?.line === b?.line &&
  a?.column === b?.column &&
  a?.category === b?.category &&
  a?.severity === b?.severity &&
  a?.message === b?.message;

/** `from` less one of each diagnostic in `others`. */
function without(from: Diagnostic[], others: Diagnostic[]): Diagnostic[] {
  const left = [...from];
  for (const other of others) take(left, other);
  return left;
}

/** Removes a diagnostic from a list, and says whether the list had it. */
function take(from: Diagnostic[], wanted: Diagnostic): boolean {
  const index = from.findIndex((d) => same(d, wanted));
  if (index !== -1) from.splice(index, 1);
  return index !== -1;
}

/**
 * Pairs what each run lost and gained on one line as a before and an after, and lists a
 * difference that several runs show once. A config repeats its rules' differences, so it
 * takes those it shares with a rule first and pairs only the rest.
 */
function merge(
  results: { run: string; removed: Diagnostic[]; added: Diagnostic[] }[],
  fixtures: readonly string[],
): Difference[] {
  const differences: Difference[] = [];
  for (const { run, removed, added } of results) {
    if (run.startsWith("configs/")) {
      for (const { after, before, runs } of differences) {
        const shown =
          (!before || removed.some((d) => same(d, before))) &&
          (!after || added.some((d) => same(d, after)));
        if (!shown) continue;
        if (before) take(removed, before);
        if (after) take(added, after);
        runs.push(run);
      }
    }
    const pairs = removed.map((before): Omit<Difference, "runs"> => {
      const index = added.findIndex(
        (d) => d.file === before.file && d.line === before.line,
      );
      return {
        after: index < 0 ? undefined : added.splice(index, 1)[0],
        before,
      };
    });
    pairs.push(...added.map((after) => ({ after })));
    for (const pair of pairs) {
      const known = differences.find(
        (d) => same(d.before, pair.before) && same(d.after, pair.after),
      );
      if (known) known.runs = [...new Set([...known.runs, run])];
      else differences.push({ ...pair, runs: [run] });
    }
  }
  const place = (d: Difference) => (d.after ?? d.before) as Diagnostic;
  return differences.sort(
    (a, b) =>
      fixtures.indexOf(place(a).file) - fixtures.indexOf(place(b).file) ||
      place(a).line - place(b).line ||
      place(a).column - place(b).column,
  );
}

/** The comparison as Markdown for a pull request's body. */
export function report({
  added,
  deleted,
  differences,
  runs,
}: Comparison): string {
  const configs = runs.filter((run) => run.startsWith("configs/")).length;
  const lines = [
    `Rules alone: ${runs.length - configs}. Configs: ${configs}. Differences: ${differences.length || "none"}.`,
  ];
  if (added.length)
    lines.push("", `Only in the working tree: ${added.join(", ")}.`);
  if (deleted.length)
    lines.push("", `Only in the base: ${deleted.join(", ")}.`);
  if (differences.length) {
    lines.push(
      "",
      "| Rule or config | Fixture | Line | Before | After |",
      "| --- | --- | --- | --- | --- |",
    );
  }
  for (const { runs: shownBy, before, after } of differences) {
    const { file, line } = (after ?? before) as Diagnostic;
    // Two findings that differ only in their column would read the same without it.
    const column = before && after && text(before) === text(after);
    const cell = (d: Diagnostic | undefined) =>
      d
        ? code(column ? `${text(d)} (column ${d.column})` : text(d))
        : "nothing";
    lines.push(
      `| ${shownBy.join(", ")} | ${file} | ${line} | ${cell(before)} | ${cell(after)} |`,
    );
  }
  return lines.join("\n");
}

/** A diagnostic without its place. One of Biome's own rules is named, by its category. */
const text = ({ category, message, severity }: Diagnostic) =>
  `${category === "plugin" ? "" : `${category} `}${severity}: ${message}`;

/**
 * Text as inline code in a table cell, so GitHub renders no `<tag>` in a message and
 * notifies nobody called `NScriptType`.
 */
function code(raw: string): string {
  const line = raw.replace(/\s*\n\s*/g, " ").replaceAll("|", "\\|");
  const longest = Math.max(
    0,
    ...(line.match(/`+/g) ?? []).map((r) => r.length),
  );
  const fence = "`".repeat(longest + 1);
  return longest ? `${fence} ${line} ${fence}` : `${fence}${line}${fence}`;
}

/** The base and the renames (old name by new name) that the command line gives. */
export function parseArguments(args: readonly string[]): {
  base: string;
  renames: Map<string, string>;
} {
  const renames = new Map<string, string>();
  const bases: string[] = [];
  for (const arg of args) {
    if (arg === "--") continue;
    const rename = /^(\w+)=(\w+)$/.exec(arg);
    if (rename) renames.set(rename[2] as string, rename[1] as string);
    else bases.push(arg);
  }
  const [base = "origin/main"] = bases;
  if (bases.length > 1 || base.startsWith("-") || base.includes("=")) {
    throw new Error(
      `Usage: npm run compare -- [base] [oldRule=newRule ...], got: ${args.join(" ")}`,
    );
  }
  return { base, renames };
}

/**
 * Checks out a commit in a temporary worktree of `repository`, with the repository's own
 * `node_modules`, and removes the worktree when `use` ends, fails or is interrupted.
 */
export async function withWorktree<T>(
  repository: string,
  commit: string,
  use: (worktree: string) => Promise<T>,
): Promise<T> {
  // realpath: Windows may give a short 8.3 name, which git would not list as the same path.
  const parent = realpathSync.native(
    mkdtempSync(join(tmpdir(), "bps-compare-")),
  );
  const worktree = join(parent, "base");
  const modules = join(worktree, "node_modules");
  let linked = false;
  let registered = false;

  const remove = () => {
    try {
      // The link itself first, so that no later delete can follow it into the real folder.
      if (linked) unlinkSync(modules);
      linked = false;
      rmSync(parent, {
        force: true,
        maxRetries: 10,
        recursive: true,
        retryDelay: 200,
      });
      if (registered)
        git(repository, "worktree", "remove", "--force", worktree);
      registered = false;
    } catch (error) {
      console.error(
        `Could not remove the temporary worktree ${worktree}: ${(error as Error).message}`,
      );
      process.exitCode = 1;
    }
  };
  const signals = ["SIGINT", "SIGTERM", "SIGHUP"] as const;
  const interrupted = (signal: NodeJS.Signals) => {
    remove();
    process.exit(128 + constants.signals[signal]);
  };
  for (const signal of signals) process.on(signal, interrupted);
  try {
    git(repository, "worktree", "add", "--detach", worktree, commit);
    registered = true;
    symlinkSync(join(repository, "node_modules"), modules, "junction");
    linked = true;
    return await use(worktree);
  } finally {
    for (const signal of signals) process.off(signal, interrupted);
    remove();
  }
}

/** Runs git and returns its output. Without lefthook: its post-checkout hook needs `node_modules`. */
const git = (cwd: string, ...args: string[]) =>
  execFileSync("git", args, {
    cwd,
    encoding: "utf8",
    env: { ...process.env, LEFTHOOK: "0" },
    stdio: ["ignore", "pipe", "pipe"],
  }).trim();

/** Builds a checkout with its own build script. The output is shown only when it fails. */
async function build(checkout: string, name: string): Promise<void> {
  try {
    await promisify(exec)("npm run build", { cwd: checkout });
  } catch (error) {
    const { stderr, stdout } = error as { stderr: string; stdout: string };
    throw new Error(`Could not build ${name}:\n${stdout}${stderr}`);
  }
}

async function main(): Promise<void> {
  const { base, renames } = parseArguments(process.argv.slice(2));
  const commit = git(root, "rev-parse", "--verify", `${base}^{commit}`);
  const fixtures = readdirSync(join(root, "test/fixtures"))
    // The one fixture Biome must not lint (test/diagnostics.test.ts).
    .filter((name) => name !== "not-linted.txt")
    .sort();

  console.error(`Building ${base} and the working tree...`);
  const found = await withWorktree(root, commit, async (worktree) => {
    // Both end before one's failure is thrown: the worktree cannot go while a build writes to it.
    const builds = await Promise.allSettled([
      build(worktree, base),
      build(root, "the working tree"),
    ]);
    for (const b of builds) if (b.status === "rejected") throw b.reason;
    console.error(`Linting ${fixtures.length} fixtures with both builds...`);
    return compare({ base: worktree, fixtures, head: root, renames });
  });

  console.log(
    `\nThe working tree compared with ${base} (${commit.slice(0, 7)}) on ${fixtures.length} fixtures.`,
  );
  const missing = Number(git(root, "rev-list", "--count", `HEAD..${commit}`));
  if (missing) {
    console.log(
      `\nThis branch lacks ${missing} commits of ${base}: what they changed shows below in reverse.`,
    );
  }
  for (const [name, old] of renames)
    console.log(`\nRenamed: ${old} to ${name}.`);
  console.log(`\n${report(found)}`);
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  // exit, not exitCode: after a failure the queued Biome runs would still start.
  main().catch((error: Error) => {
    console.error(error.message);
    process.exit(1);
  });
}
