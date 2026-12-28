// Compares what every rule and every preset's config reports on the test fixtures with what a base
// commit's build reports: `npm run compare -- [base] [old=new ...]`. CONTRIBUTING.md
// ("Evidence") says when a pull request needs it. It exits non-zero only when it could
// not compare, or could not remove the base's worktree: a difference is not a failure.
//
// Both builds lint the working tree's fixtures with the working tree's Biome, so an
// edited fixture or an updated Biome never reads as a changed rule. A fixture that only
// the base has is not linted.
import { exec, execFileSync } from "node:child_process";
import {
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  unlinkSync,
} from "node:fs";
import { constants, tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { type Diagnostic, FIXTURES, lint } from "./diagnostics.ts";

const root = fileURLToPath(new URL("../", import.meta.url));

/** One finding the two builds do not both report. */
export interface Difference {
  /** Every run that shows it: a rule alone (`noFoo`) or a config (`configs/strict`). */
  runs: string[];
  /** What the base reports, or undefined when it reports nothing there. */
  before?: Diagnostic | undefined;
  /** What the working tree reports on the same line. */
  after?: Diagnostic | undefined;
  /**
   * The rules that report this alone, for a difference that only configs show. Such a
   * rule joined or left the preset, since the rule itself did not change.
   */
  reportedAloneBy?: string[];
}

export interface Comparison {
  /** Every rule run alone. */
  rules: string[];
  /** Every config run, one per preset. */
  configs: string[];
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
  /** Whether a finding that only moved on its line is a difference. Default true. */
  columns?: boolean;
}

/** Lints the fixtures with each rule alone and with each config, from both builds. */
export async function compare({
  base,
  head,
  fixtures,
  renames = new Map(),
  columns = true,
}: CompareOptions): Promise<Comparison> {
  const was = contents(base);
  const is = contents(head);
  for (const [name, old] of renames) {
    const wrong = !was.rules.includes(old)
      ? `the base has no rule ${old}`
      : was.rules.includes(name)
        ? `the base already has a rule ${name}`
        : !is.rules.includes(name) && `the working tree has no rule ${name}`;
    if (wrong) throw new Error(`${old}=${name}: ${wrong}`);
  }

  const alone = (packageRoot: string, name: string) =>
    lint([`biome-plugin-suitescript/${name}`], fixtures, { packageRoot });
  const config = (packageRoot: string, name: string) =>
    lint([], fixtures, { extend: [name], packageRoot, pluginsOnly: false });

  const oldNames = new Set(renames.values());
  const baseOnly = was.rules.filter(
    (name) => !is.rules.includes(name) && !oldNames.has(name),
  );
  const rules = [...is.rules, ...baseOnly].map((name): Run => {
    const old = renames.get(name) ?? name;
    return {
      after: is.rules.includes(name) ? alone(head, name) : undefined,
      before: was.rules.includes(old) ? alone(base, old) : undefined,
      name,
    };
  });
  const configs = [...new Set([...is.configs, ...was.configs])].map(
    (name): Run => ({
      after: is.configs.includes(name) ? config(head, name) : undefined,
      before: was.configs.includes(name) ? config(base, name) : undefined,
      name: `configs/${name}`,
    }),
  );
  const [ruleChanges, configChanges] = await Promise.all([
    Promise.all(rules.map((run) => changes(run, columns))),
    Promise.all(configs.map((run) => changes(run, columns))),
  ]);
  const differences = merge(ruleChanges, configChanges, fixtures);
  for (const d of differences) {
    if (!d.runs.every((name) => name.startsWith("configs/"))) continue;
    d.reportedAloneBy = [];
    for (const { after, before, name } of rules) {
      const found = (await (d.after ? after : before)) ?? [];
      if (found.some((f) => same(f, d.after ?? d.before)))
        d.reportedAloneBy.push(name);
    }
  }
  const all = [...rules, ...configs];
  return {
    added: all.filter((run) => !run.before).map((run) => run.name),
    configs: configs.map((run) => run.name),
    deleted: all.filter((run) => !run.after).map((run) => run.name),
    differences,
    rules: rules.map((run) => run.name),
  };
}

/** One rule or config linted with each build, or undefined for a build that lacks it. */
interface Run {
  name: string;
  before: Promise<Diagnostic[]> | undefined;
  after: Promise<Diagnostic[]> | undefined;
}

/** What one rule or config reports with one build only. */
interface Changes {
  name: string;
  lost: Diagnostic[];
  gained: Diagnostic[];
}

/** What a run lost and gained. A build that lacks the rule or config reports nothing. */
async function changes(
  { after, before, name }: Run,
  columns: boolean,
): Promise<Changes> {
  const [was = [], is = []] = await Promise.all([before, after]);
  return {
    gained: without(is, was, columns),
    lost: without(was, is, columns),
    name,
  };
}

/** The rules and presets in a built package's manifest. Each preset has a config of its name. */
export function contents(packageRoot: string): {
  rules: string[];
  configs: string[];
  /** The rules of each preset. */
  presets: Record<string, string[]>;
} {
  const { plugins } = JSON.parse(
    readFileSync(join(packageRoot, "biome-manifest.json"), "utf8"),
  ) as {
    plugins: { presets: Record<string, string[]>; rules: object[] };
  };
  return {
    configs: Object.keys(plugins.presets),
    presets: plugins.presets,
    rules: plugins.rules.flatMap((rule) => Object.keys(rule)),
  };
}

const same = (
  a: Diagnostic | undefined,
  b: Diagnostic | undefined,
  columns = true,
) =>
  a?.file === b?.file &&
  a?.line === b?.line &&
  (!columns || a?.column === b?.column) &&
  a?.category === b?.category &&
  a?.severity === b?.severity &&
  a?.message === b?.message;

/**
 * `from` less one of each diagnostic in `others`. Without `columns`, one that has no match
 * at its own column then takes one at any column of its line.
 */
function without(
  from: Diagnostic[],
  others: Diagnostic[],
  columns: boolean,
): Diagnostic[] {
  const left = [...from];
  const moved = others.filter((other) => !take(left, other));
  if (!columns) for (const other of moved) take(left, other, false);
  return left;
}

/** Removes a diagnostic from a list, and says whether the list had it. */
function take(from: Diagnostic[], wanted: Diagnostic, columns = true): boolean {
  const index = from.findIndex((d) => same(d, wanted, columns));
  if (index !== -1) from.splice(index, 1);
  return index !== -1;
}

/**
 * Pairs what each run lost and gained on one line as a before and an after, and lists a
 * difference that several runs show once. A config repeats its rules' differences, so
 * those are taken out of it first. What is left of this package's findings there comes
 * from rules that joined or left the preset, so it is never paired.
 */
function merge(
  rules: Changes[],
  configs: Changes[],
  fixtures: readonly string[],
): Difference[] {
  const differences: Difference[] = [];
  const add = (name: string, before?: Diagnostic, after?: Diagnostic) => {
    const known = differences.find(
      (d) => same(d.before, before) && same(d.after, after),
    );
    if (!known) differences.push({ after, before, runs: [name] });
    else if (!known.runs.includes(name)) known.runs.push(name);
  };
  for (const { gained, lost, name } of rules) pair(lost, gained, name, add);
  for (const { gained, lost, name } of configs) {
    for (const { after, before, runs } of differences) {
      const shown =
        (!before || lost.some((d) => same(d, before))) &&
        (!after || gained.some((d) => same(d, after)));
      if (!shown) continue;
      if (before) take(lost, before);
      if (after) take(gained, after);
      runs.push(name);
    }
    const ours = (d: Diagnostic) => d.category === "plugin";
    for (const d of lost.filter(ours)) add(name, d);
    for (const d of gained.filter(ours)) add(name, undefined, d);
    const native = (d: Diagnostic) => !ours(d);
    pair(lost.filter(native), gained.filter(native), name, add);
  }
  const place = (d: Difference) => (d.after ?? d.before) as Diagnostic;
  return differences.sort(
    (a, b) =>
      fixtures.indexOf(place(a).file) - fixtures.indexOf(place(b).file) ||
      place(a).line - place(b).line ||
      place(a).column - place(b).column,
  );
}

/** Pairs findings of one category on one line, those at the same column first. */
function pair(
  lost: Diagnostic[],
  gained: Diagnostic[],
  name: string,
  add: (name: string, before?: Diagnostic, after?: Diagnostic) => void,
): void {
  const left = [...gained];
  const match = (before: Diagnostic, sameColumn: boolean) => {
    const after = left.find(
      (d) =>
        d.file === before.file &&
        d.line === before.line &&
        d.category === before.category &&
        (!sameColumn || d.column === before.column),
    );
    if (after) take(left, after);
    return after;
  };
  const moved = lost.filter((before) => {
    const after = match(before, true);
    if (after) add(name, before, after);
    return !after;
  });
  for (const before of moved) add(name, before, match(before, false));
  for (const after of left) add(name, undefined, after);
}

/** The comparison as Markdown for a pull request's body. */
export function report({
  added,
  configs,
  deleted,
  differences,
  rules,
}: Comparison): string {
  const lines = [
    `Rules alone: ${rules.length}. Configs: ${configs.length}. Differences: ${differences.length || "none"}.`,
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
  for (const { after, before, runs } of differences) {
    const { file, line } = (after ?? before) as Diagnostic;
    // Two findings that differ only in their column would read the same without it.
    const column = before && after && text(before) === text(after);
    const cell = (d: Diagnostic | undefined) =>
      d
        ? code(column ? `${text(d)} (column ${d.column})` : text(d))
        : "nothing";
    lines.push(
      `| ${runs.join(", ")} | ${file} | ${line} | ${cell(before)} | ${cell(after)} |`,
    );
  }
  return lines.join("\n");
}

/** A diagnostic without its place. One of Biome's own rules is named, by its category. */
export const text = ({ category, message, severity }: Diagnostic) =>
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
    if (rename) {
      const [, old, name] = rename as unknown as [string, string, string];
      if (renames.has(name)) {
        throw new Error(`${old}=${name}: ${name} already has an old name`);
      }
      renames.set(name, old);
    } else bases.push(arg);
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

  const remove = () => {
    // The link itself first, so that no later delete can follow it into the real folder.
    if (linked) unlinkSync(modules);
    linked = false;
    removeFolder(parent);
    // Asked, not remembered: a hook that fails after the checkout leaves it registered.
    const listed = git(repository, "worktree", "list", "--porcelain");
    if (listed.includes(worktree.replaceAll("\\", "/"))) {
      git(repository, "worktree", "remove", "--force", worktree);
    }
  };
  return thenRemove(worktree, remove, () => {
    git(repository, "worktree", "add", "--detach", worktree, commit);
    symlinkSync(join(repository, "node_modules"), modules, "junction");
    linked = true;
    return use(worktree);
  });
}

/** Deletes a folder, and waits for a program that still has it open. */
export const removeFolder = (folder: string) =>
  rmSync(folder, {
    force: true,
    maxRetries: 10,
    recursive: true,
    retryDelay: 200,
  });

/** Calls `remove`, which removes a temporary folder, when `use` ends, fails or is interrupted. */
export async function thenRemove<T>(
  folder: string,
  remove: () => void,
  use: () => Promise<T>,
): Promise<T> {
  const tryRemove = () => {
    try {
      remove();
    } catch (error) {
      console.error(
        `Could not remove the temporary folder ${folder}: ${(error as Error).message}`,
      );
      process.exitCode = 1;
    }
  };
  const signals = ["SIGINT", "SIGTERM", "SIGHUP"] as const;
  const interrupted = (signal: NodeJS.Signals) => {
    tryRemove();
    process.exit(128 + constants.signals[signal]);
  };
  for (const signal of signals) process.on(signal, interrupted);
  try {
    return await use();
  } finally {
    tryRemove();
    for (const signal of signals) process.off(signal, interrupted);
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
export async function build(checkout: string, name: string): Promise<void> {
  try {
    const running = promisify(exec)("npm run build", { cwd: checkout });
    // Else, after Ctrl+C, npm.cmd waits on "Terminate batch job (Y/N)?" and holds the worktree open.
    running.child.stdin?.end();
    await running;
  } catch (error) {
    const { stderr, stdout } = error as { stderr: string; stdout: string };
    throw new Error(`Could not build ${name}:\n${stdout}${stderr}`);
  }
}

async function main(): Promise<void> {
  const { base, renames } = parseArguments(process.argv.slice(2));
  const commit = git(root, "rev-parse", "--verify", `${base}^{commit}`);

  console.error(`Building ${base} and the working tree...`);
  const found = await withWorktree(root, commit, async (worktree) => {
    // Both end before one's failure is thrown: the worktree cannot go while a build writes to it.
    const builds = await Promise.allSettled([
      build(worktree, base),
      build(root, "the working tree"),
    ]);
    for (const b of builds) if (b.status === "rejected") throw b.reason;
    console.error(`Linting ${FIXTURES.length} fixtures with both builds...`);
    return compare({ base: worktree, fixtures: FIXTURES, head: root, renames });
  });

  console.log(
    `\nThe working tree compared with ${base} (${commit.slice(0, 7)}) on ${FIXTURES.length} fixtures.`,
  );
  const missing = Number(git(root, "rev-list", "--count", `HEAD..${commit}`));
  if (missing) {
    console.log(
      `\nThis branch lacks ${missing} commits of ${base}: what they changed shows below in reverse.`,
    );
  }
  if (git(root, "diff", "--name-only", commit, "--", "package-lock.json")) {
    console.log(
      "\npackage-lock.json differs: both builds used the working tree's packages, so a changed dependency is not compared.",
    );
  }
  for (const [name, old] of renames)
    console.log(`\nRenamed: ${old} to ${name}.`);
  console.log(`\n${report(found)}`);
}

if (import.meta.main) {
  // exit, not exitCode: after a failure the queued Biome runs would still start.
  main().catch((error: Error) => {
    console.error(error.message);
    process.exit(1);
  });
}
