// Times the working tree against 2.2.0, in turns in one run, and prints the ratio of each
// round: `npm run speed -- [preset | rule ...] [rounds=N]`. CONTRIBUTING.md ("Speed") says
// when to run it. By hand only: CI machines are too uneven (#451). It exits non-zero only
// when it could not time, or could not remove its temporary folder: a slower working tree or
// a number that is not trusted is not a failure.
//
// A time is that of a whole `biome lint` run, as a consumer waits for it, so it includes
// what Biome takes with no plugin. That part is timed too, and the ratio without it is
// printed as well. After 3.0 it compares the plugin with no plugin only (#491), so it
// stays when scripts/differences.ts and the 2.2.0 package go.
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  writeFileSync,
} from "node:fs";
import { availableParallelism, cpus, tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { isDeepStrictEqual } from "node:util";
import { bundle } from "./bundle.ts";
import { build, contents, removeFolder, thenRemove } from "./compare.ts";
import { FIXTURES, parse, spawnBiome } from "./diagnostics.ts";
import { load } from "./differences.ts";
import { largeScripts } from "./large-scripts.ts";
import { PRESET_NAMES } from "./sources.ts";

const root = fileURLToPath(new URL("../", import.meta.url));
const BASE = join(root, "node_modules/biome-plugin-suitescript-2.2.0");

/** What takes a turn in each round. The two that are compared run one after the other. */
const VERSIONS = ["2.2.0", "working tree", "no plugin"] as const;
export type Version = (typeof VERSIONS)[number];

/** One run of Biome on one target. */
export interface Run {
  seconds: number;
  /** How many findings the plugin reported. */
  reports: number;
}

export interface Timing {
  target: string;
  /** Each version's runs, one for each round. */
  runs: Record<Version, Run[]>;
  /** How busy the computer was with other work just before each run, from 0 to 1. */
  busy: number[];
}

export interface TimeOptions {
  targets: readonly string[];
  rounds: number;
  lint: (version: Version, target: string) => Promise<Run>;
  /** How busy the computer is now, from 0 to 1. */
  busy: () => Promise<number>;
}

/**
 * Lints each target with each version, once in every round. The order turns around from
 * round to round, so that neither version always goes first, and a first round that warms
 * up the disk cache is not kept. Throws when a version did not do its work: one that
 * does not report what it did at first, or a working tree that reports nothing where 2.2.0
 * reports something, is not fast.
 */
export async function time({
  busy,
  lint,
  rounds,
  targets,
}: TimeOptions): Promise<Timing[]> {
  const timings = targets.map(
    (target): Timing => ({
      busy: [],
      runs: { "2.2.0": [], "no plugin": [], "working tree": [] },
      target,
    }),
  );
  const expected = new Map<string, number>();
  for (let round = 0; round <= rounds; round++) {
    const order = round % 2 ? VERSIONS : VERSIONS.toReversed();
    for (const { busy: loads, runs, target } of timings) {
      for (const version of order) {
        const load = await busy();
        const run = await lint(version, target);
        const key = `${version} on ${target}`;
        const before = expected.get(key) ?? run.reports;
        if (run.reports !== before) {
          throw new Error(
            `${key} reported ${before} findings, then ${run.reports}: it did not do the same work each time.`,
          );
        }
        expected.set(key, before);
        if (round === 0) continue;
        loads.push(load);
        runs[version].push(run);
      }
      if (
        expected.get(`2.2.0 on ${target}`) &&
        !expected.get(`working tree on ${target}`)
      ) {
        throw new Error(
          `The working tree reported nothing on ${target}, and 2.2.0 did: its time means nothing.`,
        );
      }
    }
  }
  return timings;
}

/** The range and the median, and the range without the farthest eighth on each side. */
function spread(values: readonly number[]) {
  const sorted = values.toSorted((a, b) => a - b);
  const at = (index: number) => sorted[index] ?? Number.NaN;
  const last = sorted.length - 1;
  const cut = Math.floor(sorted.length / 8);
  return {
    high: at(last - cut),
    low: at(cut),
    max: at(last),
    median: (at(Math.floor(last / 2)) + at(Math.ceil(last / 2))) / 2,
    min: at(0),
  };
}

/** With more other work than this, on average, Biome does not get the processors it uses. */
const MAX_BUSY = 0.2;
/** How far the ratios may lie from their median, as a part of it. One in eight on each side may lie farther. */
const MAX_SPREAD = 0.1;
const MIN_ROUNDS = 4;
/** What a version adds to Biome's own time can be measured from this part of that time on. */
const MIN_ADDED = 0.1;
const TOO_SMALL = "too small to measure";

/** What was timed: a preset, or the working tree's names of the rules. */
type What = string | readonly string[];

/**
 * Why the numbers cannot be trusted. Empty when they can. It judges the ratio that the
 * report has in bold: without Biome's own time for a list of rules, else of the whole time.
 */
export function doubts(timings: readonly Timing[], what: What): string[] {
  const found: string[] = [];
  // On one target it is no doubt: a rule that finds nothing there still does its work.
  if (!timings.some(({ runs }) => runs["working tree"][0]?.reports)) {
    found.push(
      "neither version found anything, so nothing shows that the rules had work to do",
    );
  }
  const rounds = timings[0]?.runs["2.2.0"].length ?? 0;
  if (rounds < MIN_ROUNDS) {
    found.push(`${rounds} rounds are too few: use ${MIN_ROUNDS}`);
  }
  for (const timing of timings) {
    const { busy, target } = timing;
    // Written so that a load that is no number is a doubt too.
    if (!(average(busy) <= MAX_BUSY)) {
      found.push(
        `other programs used ${percent(average(busy))} of the processors during ${target}, and more than ${percent(MAX_BUSY)} is too much, so close them and run it again`,
      );
    }
    const ratios =
      typeof what === "string" ? ratiosOf(timing) : pluginRatiosOf(timing);
    if (ratios === TOO_SMALL) {
      found.push(`what the rules take on ${target} is ${TOO_SMALL}`);
    }
    if (typeof ratios === "string") continue;
    const { high, low, median } = spread(ratios);
    if (Math.max(high - median, median - low) > MAX_SPREAD * median) {
      found.push(
        `the ratios on ${target} are too far apart, ${low.toFixed(2)} to ${high.toFixed(2)}, and more than ${percent(MAX_SPREAD)} from their median is too much`,
      );
    }
  }
  return found;
}

const average = (values: readonly number[]) =>
  values.reduce((sum, value) => sum + value, 0) / values.length;
const percent = (part: number) =>
  Number.isNaN(part) ? "an unknown part" : `${Math.round(part * 100)}%`;

/** The working tree's time divided by that of 2.2.0 in the same round. */
const ratiosOf = ({ runs }: Timing) =>
  runs["working tree"].map(
    (run, round) => run.seconds / (runs["2.2.0"][round]?.seconds ?? Number.NaN),
  );

/**
 * The same ratios, less what Biome took with no plugin in each round, or in words why there
 * are none: a version whose median is so close to Biome's own time would give noise.
 */
function pluginRatiosOf({ runs }: Timing): number[] | string {
  /** What a version added in each round, as a part of Biome's own time. */
  const added = (version: Version) =>
    runs["no plugin"].map(
      (none, round) =>
        (runs[version][round]?.seconds ?? Number.NaN) / none.seconds - 1,
    );
  const was = added("2.2.0");
  const is = added("working tree");
  if (spread(was).median < MIN_ADDED) return TOO_SMALL;
  if (spread(is).median < MIN_ADDED) {
    return `the working tree adds less than ${percent(MIN_ADDED)} to Biome's own time`;
  }
  return is.map((part, round) => part / (was[round] ?? Number.NaN));
}

/** The result as Markdown, for a pull request. The ratio to read is in bold. */
export function report(timings: readonly Timing[], what: What): string {
  const lines: string[] = [];
  for (const timing of timings) {
    const { busy, runs, target } = timing;
    const whole = ratiosOf(timing);
    const plugin = pluginRatiosOf(timing);
    const line = (name: string, ratios: number[] | string, bold: boolean) => {
      let text = `${name}: ${ratios}`;
      if (typeof ratios !== "string") {
        const { max, median, min } = spread(ratios);
        text = `${name}: median ${median.toFixed(2)}, range ${min.toFixed(2)} to ${max.toFixed(2)}`;
      }
      return bold ? `**${text}**` : text;
    };
    const time = (version: Version, round: number) =>
      runs[version][round]?.seconds.toFixed(2);
    const reports = (version: Version) => runs[version][0]?.reports;
    const isPreset = typeof what === "string";
    lines.push(
      `### ${target}`,
      "",
      line("Ratio of the whole time", whole, isPreset),
      "",
      line("Ratio without Biome's own time", plugin, !isPreset),
      "",
      "| Round | 2.2.0 (s) | Working tree (s) | No plugin (s) | Ratio | Without Biome |",
      "| --- | --- | --- | --- | --- | --- |",
      ...whole.map(
        (ratio, round) =>
          `| ${round + 1} | ${time("2.2.0", round)} | ${time("working tree", round)} | ${time("no plugin", round)} | ${ratio.toFixed(2)} | ${typeof plugin === "string" ? "-" : plugin[round]?.toFixed(2)} |`,
      ),
      "",
      `Findings of the plugin: ${reports("2.2.0")} with 2.2.0, ${reports("working tree")} with the working tree.${reports("2.2.0") || !reports("working tree") ? "" : " Only the working tree found something here."}`,
      `Other programs used ${percent(average(busy))} of the processors on average between the runs, at most ${percent(Math.max(...busy))}.`,
      "",
    );
  }
  const why = doubts(timings, what);
  lines.push(
    why.length
      ? `**DO NOT TRUST these numbers:** ${why.join("; ")}.`
      : "The computer was quiet enough to trust the ratios in bold.",
  );
  return lines.join("\n");
}

/** Reads the command's arguments: one preset or some rules, and the number of rounds. */
export function parseArguments(args: readonly string[]): {
  /** A preset, or the working tree's names of the rules. */
  what: string | string[];
  rounds: number;
} {
  const names = [
    ...new Set(args.filter((arg) => arg !== "--" && !arg.includes("="))),
  ];
  const options = args.filter((arg) => arg.includes("="));
  const [first = "recommended"] = names;
  const isPreset = (name: string) =>
    (PRESET_NAMES as readonly string[]).includes(name);
  const rounds = Number(
    /^rounds=(\d+)$/.exec(options[0] ?? `rounds=${MIN_ROUNDS}`)?.[1],
  );
  if (
    !rounds ||
    options.length > 1 ||
    names.some((name) => name.startsWith("-")) ||
    (names.length > 1 && names.some(isPreset))
  ) {
    throw new Error(
      `Usage: npm run speed -- [${PRESET_NAMES.join(" | ")} | rule ...] [rounds=N], got: ${args.join(" ")}`,
    );
  }
  return { rounds, what: isPreset(first) ? first : names };
}

export interface ProjectOptions {
  /** A folder that exists, for the files and Biome's configs. */
  dir: string;
  /** The folders of the two built packages. */
  base: string;
  head: string;
  what: What;
  /** The name 2.2.0 has for each renamed rule, by its new name. */
  renames?: ReadonlyMap<string, string>;
}

/**
 * Writes a Biome config for each version and returns what lints a folder of the project
 * with one. A preset is timed as `configs/<preset>`, with the native rules it sets. A list
 * of rules is bundled from each package first, as the build does for a preset: rules loaded
 * by name share nothing, so their time would not be what they take in a preset. Prints a
 * note when the native rules of a preset are not the same in both versions.
 */
export async function project({
  base,
  dir,
  head,
  renames = new Map(),
  what,
}: ProjectOptions): Promise<TimeOptions["lint"]> {
  const configs: Record<Version, object> = {
    "2.2.0": {},
    "no plugin": {},
    "working tree": {},
  };
  if (typeof what === "string") {
    const config = (folder: string) => join(folder, `configs/${what}.json`);
    configs["2.2.0"] = { extends: [config(base)] };
    configs["working tree"] = { extends: [config(head)] };
    const native = (folder: string) => ({
      ...JSON.parse(readFileSync(config(folder), "utf8")),
      plugins: [],
    });
    configs["no plugin"] = native(head);
    if (!isDeepStrictEqual(native(base), native(head))) {
      console.log(
        `The native rules of configs/${what} are not those of 2.2.0. The ratios include that difference, and "no plugin" has those of the working tree.\n`,
      );
    }
  } else {
    const linter = { rules: { preset: "none" } };
    configs["no plugin"] = { linter };
    for (const [version, folder, rules] of [
      ["2.2.0", base, what.map((name) => renames.get(name) ?? name)],
      ["working tree", head, what],
    ] as const) {
      const known = contents(folder).rules;
      const missing = rules.filter((name) => !known.includes(name));
      if (missing.length) {
        throw new Error(
          `${version} has no ${missing.join(", ")}: name rules that both versions have.`,
        );
      }
      const file = `${version}.js`;
      await bundle(file, rules, folder, join(dir, file));
      configs[version] = { linter, plugins: [`./${file}`] };
    }
  }
  for (const [version, config] of Object.entries(configs)) {
    writeFileSync(join(dir, `${version}.json`), JSON.stringify(config));
  }
  return async (version, target) => {
    const args = [
      "lint",
      "--reporter=rdjson",
      "--max-diagnostics=none",
      `--config-path=${version}.json`,
      target,
    ];
    const start = performance.now();
    const finished = await spawnBiome(dir, args);
    const took = (performance.now() - start) / 1000;
    // Throws when Biome or a rule failed, or when no file was linted.
    const found = parse(finished, [target]);
    return {
      reports: found.filter((d) => d.category === "plugin").length,
      seconds: took,
    };
  };
}

/** How busy all processors are over a quarter of a second, from 0 to 1. */
async function busyNow(): Promise<number> {
  const read = () => {
    let idle = 0;
    let total = 0;
    for (const { times } of cpus()) {
      idle += times.idle;
      total += times.idle + times.irq + times.nice + times.sys + times.user;
    }
    return { idle, total };
  };
  const before = read();
  await sleep(250);
  const after = read();
  return 1 - (after.idle - before.idle) / (after.total - before.total);
}

async function main(): Promise<void> {
  const { rounds, what } = parseArguments(process.argv.slice(2));
  if (!existsSync(BASE)) throw new Error("2.2.0 is missing: run `npm ci`.");
  const list = (await load(join(root, "scripts/differences"))).map(
    ({ entry }) => entry,
  );
  // Files that 2.2.0 fails or hangs on, and the old names of renamed rules.
  const leftOut = list.flatMap((e) => ("notLinted" in e ? [e.notLinted] : []));
  const renames = new Map(
    list.flatMap((e) =>
      "renamedFrom" in e && e.renamedFrom ? [[e.rule, e.renamedFrom]] : [],
    ),
  );
  console.error("Building the working tree...");
  await build(root, "the working tree");

  const dir = realpathSync.native(mkdtempSync(join(tmpdir(), "bps-speed-")));
  await thenRemove(
    dir,
    () => removeFolder(dir),
    async () => {
      const fixtures = FIXTURES.filter((name) => !leftOut.includes(name));
      mkdirSync(join(dir, "fixtures"));
      for (const name of fixtures) {
        cpSync(join(root, "test/fixtures", name), join(dir, "fixtures", name));
      }
      const large = Object.entries(largeScripts());
      mkdirSync(join(dir, "large"));
      for (const [name, text] of large) {
        writeFileSync(join(dir, "large", name), text);
      }
      const lint = await project({
        base: BASE,
        dir,
        head: root,
        renames,
        what,
      });
      console.error(
        `Linting ${fixtures.length} fixtures and ${large.length} large files, ${rounds} rounds and one to warm up. Leave the computer alone...`,
      );
      const targets = ["fixtures", "large"];
      const timings = await time({ busy: busyNow, lint, rounds, targets });
      const { version } = JSON.parse(
        readFileSync(
          join(root, "node_modules/@biomejs/biome/package.json"),
          "utf8",
        ),
      ) as { version: string };
      const name =
        typeof what === "string" ? `configs/${what}` : what.join(", ");
      console.log(
        `## ${name}: the working tree against 2.2.0\n\nBiome ${version}, ${availableParallelism()} processors, ${process.platform}. \`fixtures\` is ${fixtures.length} files of \`test/fixtures/\`, \`large\` is ${large.length} generated files of ${large.map(([, text]) => text.split("\n").length).join(", ")} lines. A ratio below 1 means that the working tree is faster.\n\n${report(timings, what)}`,
      );
    },
  );
}

if (import.meta.main) {
  main().catch((error: Error) => {
    console.error(error.message);
    process.exit(1);
  });
}
