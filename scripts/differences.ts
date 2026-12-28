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
import { build, type Comparison, compare, contents, text } from "./compare.ts";
import { FIXTURES, probes, type Severity } from "./diagnostics.ts";

const root = fileURLToPath(new URL("../", import.meta.url));
const LIST = join(root, "scripts/differences");
const BASE = join(root, "node_modules/biome-plugin-suitescript-2.2.0");

/** Line numbers by file: a fixture's name, or `probes/<name>.js`. */
export type Places = Record<string, number[]>;

/** What a file of the list holds. */
export type Entry = RuleEntry | LeftOut;

/** A file that this command does not lint, since 2.2.0 fails or hangs on it. */
interface LeftOut {
  /** The fixture's name, or `probes/<name>.js`. */
  notLinted: string;
  /** The issue, and what 2.2.0 does with the file. */
  reason: string;
}

/** One reason, and the differences of one rule that it explains. */
interface RuleEntry {
  /** The rule's name now, or in 2.2.0. For what only a config shows: `configs/<preset>`. */
  rule: string;
  /** What names a results page (`docs/verification/results/...`) or an issue (`#451` is the spec). */
  reason: string;
  /** The rule's name in 2.2.0. What it reports is still compared. */
  renamedFrom?: string;
  /** The rule is new. This covers all it reports, but not its presets (`joined`). */
  added?: true;
  /** The rule is gone. This covers all it reported. */
  removed?: true;
  /** The presets the rule is in now, and was not in 2.2.0. */
  joined?: string[];
  /** The presets the rule was in in 2.2.0, and is not now. */
  left?: string[];
  /** Where it reports something that 2.2.0 does not: a line twice for two reports, unless they are identical. */
  gained?: Places;
  /** Where 2.2.0 reports something that it does not: a line twice for two reports, unless they are identical. */
  lost?: Places;
  /** A finding's severity, wherever it changed so, or only `at` these places. */
  severity?: Changed<Severity>;
  /** The part of the message that changed, before and after, wherever it changed so, or only `at` these places. */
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
  kind: Exclude<keyof RuleEntry, "rule" | "reason">;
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

/** Whether an entry's claim covers a change. */
const covers = (claim: Change, change: Change) =>
  claim.rule === change.rule &&
  claim.kind === change.kind &&
  (claim.what === undefined || claim.what === change.what) &&
  (claim.before === undefined ||
    claim.after === undefined ||
    // The whole message, so that another report on the same line is not taken for it.
    (!!change.before?.includes(claim.before) &&
      change.before.split(claim.before).join(claim.after) === change.after));

const places = (at: Places = {}) =>
  Object.entries(at).flatMap(([file, lines]) =>
    lines.map((line) => `${file}:${line}`),
  );

/** Each change an entry says there is. */
function claimsOf(entry: RuleEntry, rule: string): Change[] {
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

/** The entries that leave a file out, and those of the rules. */
function split(list: readonly Listed[]) {
  const leftOut: (LeftOut & { file: string })[] = [];
  const ofRules: { file: string; entry: RuleEntry }[] = [];
  for (const { entry, file } of list) {
    if ("notLinted" in entry) leftOut.push({ ...entry, file });
    else ofRules.push({ entry, file });
  }
  return { leftOut, ofRules };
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
  const { leftOut, ofRules } = split(list);
  const renames = new Map(
    ofRules.flatMap(({ entry: { renamedFrom, rule } }) =>
      renamedFrom ? [[rule, renamedFrom] as const] : [],
    ),
  );
  const linted = files.filter(
    (name) => !leftOut.some(({ notLinted }) => notLinted === name),
  );
  const changes = await changesBetween(base, head, linted, renames);

  // An entry written before its rule was renamed names it by its old name.
  const { rules } = contents(head);
  const now = new Map([...renames].map(([name, old]) => [old, name]));
  const entries = ofRules.map(({ entry, file }) => {
    const { rule } = entry;
    const name = rules.includes(rule) ? rule : (now.get(rule) ?? rule);
    return { claims: claimsOf(entry, name), entry, file };
  });
  const problems = entries.flatMap(({ claims, entry, file }) => {
    const problem = claims.length
      ? reasonProblem(entry.reason)
      : "covers nothing: say what changed";
    return problem ? [`${file}: ${entry.rule} ${problem}`] : [];
  });
  for (const { file, notLinted, reason } of leftOut) {
    const problem = reasonProblem(reason);
    if (problem) problems.push(`${file}: ${notLinted} ${problem}`);
    if (!files.includes(notLinted)) {
      problems.push(`${file}: ${notLinted} is not a fixture or a probe`);
    }
  }

  const unlisted = new Set(changes);
  const stale: string[] = [];
  for (const { claims, file } of entries) {
    for (const claim of claims) {
      let found = changes.filter((change) => covers(claim, change));
      // One line number is one report, so that a second one there is not missed.
      if (claim.kind === "gained" || claim.kind === "lost") {
        found = found.filter((change) => unlisted.has(change)).slice(0, 1);
      }
      for (const change of found) unlisted.delete(change);
      if (!found.length) {
        stale.push(`no longer a difference: ${file}: ${show(claim)}`);
      }
    }
  }
  return [
    ...problems,
    ...[...unlisted].map((change) => `not listed: ${show(change)}`),
    ...stale,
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
  const found = await compare({
    base,
    columns: false,
    fixtures: files,
    head,
    renames,
  });
  const moves = presetMoves(base, head, found, renames);
  return [
    ...[...renames].map(
      ([rule, what]): Change => ({ kind: "renamedFrom", rule, what }),
    ),
    ...found.added.map((rule): Change => ({ kind: "added", rule })),
    ...found.deleted.map((rule): Change => ({ kind: "removed", rule })),
    ...moves,
    ...reportChanges(found, moves),
  ];
}

/** The presets each rule joined or left. A removed rule left them all, which goes without saying. */
function presetMoves(
  base: string,
  head: string,
  { added, configs, deleted, rules }: Comparison,
  renames: ReadonlyMap<string, string>,
): Change[] {
  const was = contents(base).presets;
  const is = contents(head).presets;
  const presets = configs
    .filter((name) => !added.includes(name) && !deleted.includes(name))
    .map((name) => name.replace("configs/", ""));
  return rules
    .filter((name) => !deleted.includes(name))
    .flatMap((rule) =>
      presets.flatMap((what): Change[] => {
        const before = was[what]?.includes(renames.get(rule) ?? rule);
        const after = is[what]?.includes(rule);
        if (before === after) return [];
        return [{ kind: after ? "joined" : "left", rule, what }];
      }),
    );
}

/** What the rules, and the configs beyond their rules, report differently. */
function reportChanges(
  { added, deleted, differences }: Comparison,
  moves: Change[],
): Change[] {
  const oneSided = new Set([...added, ...deleted]);
  return differences.flatMap(({ after, before, reportedAloneBy, runs }) => {
    const place = after ?? before;
    if (!place) return [];
    const what = `${place.file}:${place.line}`;
    return runs.flatMap((run): Change[] => {
      const config = run.startsWith("configs/");
      // A config repeats what its rules show, which is a change of the rule.
      if (oneSided.has(run) || (config && !reportedAloneBy)) return [];
      if (before && after) {
        return (["severity", "message"] as const)
          .filter((kind) => before[kind] !== after[kind])
          .map((kind) => ({
            after: after[kind],
            before: before[kind],
            kind,
            rule: run,
            what,
          }));
      }
      const explained = moves.some(
        (move) =>
          move.kind === (after ? "joined" : "left") &&
          `configs/${move.what}` === run &&
          reportedAloneBy?.includes(move.rule),
      );
      if (explained) return [];
      const by = reportedAloneBy?.length
        ? `${reportedAloneBy.join(" or ")} `
        : "";
      return [
        {
          [after ? "after" : "before"]: by + text(place),
          kind: after ? "gained" : "lost",
          rule: run,
          what,
        },
      ];
    });
  });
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
  const { leftOut, ofRules } = split(list);
  const names = leftOut.map(({ notLinted }) => notLinted).join(", ");
  console.error(
    `Linting ${files.length} fixtures and probes with 2.2.0 and the working tree, less ${leftOut.length} that the list leaves out${names && ` (${names})`}...`,
  );
  const problems = await check({ base: BASE, files, head: root, list });
  if (problems.length) {
    throw new Error(
      `${problems.join("\n")}\n\n${problems.length} problems. CONTRIBUTING.md, "Differences from 2.2.0", says how to list a difference.`,
    );
  }
  console.log(
    `Every difference from 2.2.0 is listed with its reason (${ofRules.length} entries, and ${leftOut.length} files not linted).`,
  );
}

if (import.meta.main) {
  // exit, not exitCode: after a failure the queued Biome runs would still start.
  main().catch((error: Error) => {
    console.error(error.message);
    process.exit(1);
  });
}
