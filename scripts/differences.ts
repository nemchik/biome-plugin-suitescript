// Fails when the working tree reports something 2.2.0 did not, or the other way round, and no
// entry in scripts/differences/ gives the reason: `npm run differences`. An entry that
// matches no difference fails too. CONTRIBUTING.md ("Differences from 2.2.0") says how to
// add one. This goes, with the list and the 2.2.0 package, when 3.0 is released (#451).
//
// 2.2.0 is the published package, installed by `npm ci` under another name. Both lint the
// working tree's fixtures and probes with the working tree's Biome.
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build, compare, contents, text } from "./compare.ts";
import { FIXTURES, probes } from "./diagnostics.ts";

const root = fileURLToPath(new URL("../", import.meta.url));
const LIST = join(root, "scripts/differences");
const BASE = join(root, "node_modules/biome-plugin-suitescript-2.2.0");

/** Line numbers by file: a fixture's name, or `probes/<name>.js`. */
export type Places = Record<string, number[]>;

/** One reason, and the differences of one rule that it explains. */
export interface Entry {
  /** The rule's name now, or in 2.2.0. For what only a config shows: `configs/<preset>`. */
  rule: string;
  /** What names a results page (`docs/verification/results/...`) or an issue (`#451` is the spec). */
  reason: string;
  /** The rule's name in 2.2.0. What it reports is still compared. */
  renamedFrom?: string;
  /** The rule is new. This covers all it reports. */
  added?: true;
  /** The rule is gone. This covers all it reported. */
  removed?: true;
  /** The presets the rule is in now, and was not in 2.2.0. */
  joined?: string[];
  /** The presets the rule was in in 2.2.0, and is not now. */
  left?: string[];
  /** Where it reports something that 2.2.0 does not. */
  gained?: Places;
  /** Where 2.2.0 reports something that it does not. */
  lost?: Places;
  /** A finding's severity, wherever it changed so, or only `at` these places. */
  severity?: Changed<"error" | "warn" | "info">;
  /** A part of the message before and after, wherever it changed so, or only `at` these places. */
  message?: Changed<string>;
}

interface Changed<T> {
  before: T;
  after: T;
  at?: Places;
}

/** An entry, and the file of the list it is in. */
interface Listed {
  file: string;
  entry: Entry;
}

/** One thing that changed, or that an entry says did: the smallest thing an entry covers. */
interface Change {
  rule: string;
  kind: Exclude<keyof Entry, "rule" | "reason">;
  /** The preset, the old name, or the place as `file:line`. */
  what?: string | undefined;
  before?: string;
  after?: string;
}

const show = ({ after, before, kind, rule, what }: Change) =>
  [
    rule,
    kind,
    ...(what ? [what] : []),
    ...(before && after
      ? [`(${before} -> ${after})`]
      : before || after
        ? [`(${before ?? after})`]
        : []),
  ].join(" ");

/** Whether what an entry says covers a change. */
const covers = (said: Change, change: Change) =>
  said.rule === change.rule &&
  said.kind === change.kind &&
  (said.what === undefined || said.what === change.what) &&
  (said.before === undefined || !!change.before?.includes(said.before)) &&
  (said.after === undefined || !!change.after?.includes(said.after));

const places = (at: Places = {}) =>
  Object.entries(at).flatMap(([file, lines]) =>
    lines.map((line) => `${file}:${line}`),
  );

/** Everything an entry says changed. */
function said(entry: Entry, rule: string): Change[] {
  const each = (kind: Change["kind"], whats: string[] = []) =>
    whats.map((what): Change => ({ kind, rule, what }));
  const changed = (kind: "severity" | "message"): Change[] => {
    const change = entry[kind];
    if (!change) return [];
    const { after, at, before } = change;
    return (at ? places(at) : [undefined]).map((what) => ({
      after,
      before,
      kind,
      rule,
      what,
    }));
  };
  return [
    ...each("renamedFrom", entry.renamedFrom ? [entry.renamedFrom] : []),
    ...(entry.added ? [{ kind: "added", rule } as const] : []),
    ...(entry.removed ? [{ kind: "removed", rule } as const] : []),
    ...each("joined", entry.joined),
    ...each("left", entry.left),
    ...each("gained", places(entry.gained)),
    ...each("lost", places(entry.lost)),
    ...changed("severity"),
    ...changed("message"),
  ];
}

export interface CheckOptions {
  /** The folder of the built package to compare with. */
  base: string;
  /** The folder of the working tree's built package. */
  head: string;
  /** Fixtures and probes, by the names `lint()` takes. */
  files: readonly string[];
  list: readonly Listed[];
}

/** Everything wrong with the list: a difference it lacks, and an entry with none. */
export async function check({
  base,
  files,
  head,
  list,
}: CheckOptions): Promise<string[]> {
  const renames = new Map(
    list.flatMap(({ entry: { renamedFrom, rule } }) =>
      renamedFrom ? [[rule, renamedFrom] as const] : [],
    ),
  );
  const changes = await changesBetween(base, head, files, renames);

  // An entry written before its rule was renamed names it by its old name.
  const { rules } = contents(head);
  const now = new Map([...renames].map(([name, old]) => [old, name]));
  const entries = list.map(({ entry, file }) => {
    const { rule } = entry;
    const name = rules.includes(rule) ? rule : (now.get(rule) ?? rule);
    return { entry, file, said: said(entry, name) };
  });
  const everythingSaid = entries.flatMap((e) => e.said);
  return [
    ...entries.flatMap(({ entry, file, said }) => {
      const problem = said.length
        ? reasonProblem(entry.reason)
        : "covers nothing: say what changed";
      return problem ? [`${file}: ${entry.rule} ${problem}`] : [];
    }),
    ...changes
      .filter((change) => !everythingSaid.some((s) => covers(s, change)))
      .map((change) => `not listed: ${show(change)}`),
    ...entries.flatMap(({ file, said }) =>
      said
        .filter((s) => !changes.some((change) => covers(s, change)))
        .map((s) => `no longer a difference: ${file}: ${show(s)}`),
    ),
  ];
}

function reasonProblem(reason: string): string | undefined {
  const pages = reason.match(/docs\/verification\/results\/[\w-]+\.md/g) ?? [];
  if (!pages.length && !/#\d+/.test(reason)) {
    return "needs a reason that names a results page or an issue (#451 is the spec)";
  }
  const missing = pages.find((page) => !existsSync(join(root, page)));
  return missing && `has a reason that names a missing page, ${missing}`;
}

/** Every change between two built packages, in rules, presets and what they report. */
async function changesBetween(
  base: string,
  head: string,
  files: readonly string[],
  renames: ReadonlyMap<string, string>,
): Promise<Change[]> {
  const { added, configs, deleted, differences, rules } = await compare({
    base,
    columns: false,
    fixtures: files,
    head,
    renames,
  });
  const oneSided = new Set([...added, ...deleted]);
  const changes: Change[] = [
    ...[...renames].map(
      ([rule, what]): Change => ({ kind: "renamedFrom", rule, what }),
    ),
    ...added.map((rule): Change => ({ kind: "added", rule })),
    ...deleted.map((rule): Change => ({ kind: "removed", rule })),
  ];

  const was = contents(base).presets;
  const is = contents(head).presets;
  const moved = new Set<string>();
  for (const rule of rules.filter((name) => !oneSided.has(name))) {
    for (const config of configs.filter((name) => !oneSided.has(name))) {
      const what = config.replace("configs/", "");
      const before = was[what]?.includes(renames.get(rule) ?? rule);
      const after = is[what]?.includes(rule);
      if (before === after) continue;
      changes.push({ kind: after ? "joined" : "left", rule, what });
      moved.add(`${after ? "gained" : "lost"} ${rule} ${config}`);
    }
  }

  for (const { after, before, rules: alone, runs } of differences) {
    const place = after ?? before;
    if (!place) continue;
    const what = `${place.file}:${place.line}`;
    const kind = after ? "gained" : "lost";
    for (const rule of runs) {
      // A config repeats what its rules show, which is reported for the rule.
      if (oneSided.has(rule) || (!alone && rule.startsWith("configs/"))) {
        continue;
      }
      if (alone?.some((name) => moved.has(`${kind} ${name} ${rule}`))) continue;
      if (!before || !after) {
        const by = alone?.length ? `${alone.join(" or ")} ` : "";
        changes.push({
          [after ? "after" : "before"]: by + text(place),
          kind,
          rule,
          what,
        });
        continue;
      }
      if (before.severity !== after.severity) {
        changes.push({
          after: after.severity,
          before: before.severity,
          kind: "severity",
          rule,
          what,
        });
      }
      if (before.message !== after.message) {
        changes.push({
          after: after.message,
          before: before.message,
          kind: "message",
          rule,
          what,
        });
      }
    }
  }
  return changes;
}

/** Every entry in the list's folder, one file for each ticket. No folder is an empty list. */
export async function load(dir: string): Promise<Listed[]> {
  const files = existsSync(dir) ? readdirSync(dir).sort() : [];
  const lists = files.map(async (file) => {
    const { default: entries } = (await import(
      pathToFileURL(join(dir, file)).href
    )) as { default: Entry[] };
    return entries.map((entry) => ({ entry, file }));
  });
  return (await Promise.all(lists)).flat();
}

async function main(): Promise<void> {
  if (!existsSync(BASE)) throw new Error("2.2.0 is missing: run `npm ci`.");
  const list = await load(LIST);
  console.error("Building the working tree...");
  await build(root, "the working tree");
  const files = [...FIXTURES, ...probes()];
  console.error(
    `Linting ${files.length} fixtures and probes with 2.2.0 and the working tree...`,
  );
  const problems = await check({ base: BASE, files, head: root, list });
  if (problems.length) {
    throw new Error(
      `${problems.join("\n")}\n\n${problems.length} problems. CONTRIBUTING.md, "Differences from 2.2.0", says how to list a difference.`,
    );
  }
  console.log(
    `Every difference from 2.2.0 is listed with its reason (${list.length} entries).`,
  );
}

if (import.meta.main) {
  // exit, not exitCode: after a failure the queued Biome runs would still start.
  main().catch((error: Error) => {
    console.error(error.message);
    process.exit(1);
  });
}
