// `npm run speed` (scripts/speed.ts): the turns, what is refused as a time, what the numbers
// say, and one real run of Biome for a preset and for a list of rules. No test looks at how
// fast anything is: the command is run by hand.
import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { requireBuild } from "../scripts/built.ts";
import { lintProject } from "../scripts/diagnostics.ts";
import { largeScripts } from "../scripts/large-scripts.ts";
import {
  doubts,
  parseArguments,
  project,
  type Run,
  report,
  type Timing,
  time,
  type Version,
} from "../scripts/speed.ts";
import { builtPackage, folder } from "./tiny-package.ts";

/** The timing of one target, with these seconds in each round. */
const timing = (
  was: number[],
  is: number[],
  { busy = [0.05], none = 0.5, reports = 7 } = {},
): Timing => {
  const runs = (all: number[]) => all.map((seconds) => ({ reports, seconds }));
  return {
    busy,
    runs: {
      "2.2.0": runs(was),
      "no plugin": runs(was.map(() => none)),
      "working tree": runs(is),
    },
    target: "fixtures",
  };
};
const same = [4, 4, 4, 4];

/** Times one target with made-up runs: what each version reports, given how often it ran before. */
async function timed(
  reports: (version: Version, before: number) => number,
  { rounds = 2, targets = ["fixtures"] } = {},
) {
  const turns: Version[] = [];
  const found = await time({
    busy: async () => turns.length,
    lint: async (version) => {
      const before = turns.filter((turn) => turn === version).length;
      turns.push(version);
      return { reports: reports(version, before), seconds: turns.length };
    },
    rounds,
    targets,
  });
  return { found, turns };
}

test("the versions take turns, in the other order each round, and the warm-up is not kept", async () => {
  const { found, turns } = await timed(() => 1);
  const order: Version[] = ["2.2.0", "working tree", "no plugin"];
  assert.deepEqual(turns, [
    ...order.toReversed(),
    ...order,
    ...order.toReversed(),
  ]);
  const seconds = (version: Version) =>
    found[0]?.runs[version].map((run) => run.seconds);
  assert.deepEqual(seconds("2.2.0"), [4, 9]);
  assert.deepEqual(seconds("working tree"), [5, 8]);
  const targets = ["fixtures", "large"];
  const both = await timed(() => 1, { rounds: 1, targets });
  assert.deepEqual(
    both.found.map(({ busy }) => busy),
    [
      [6, 7, 8],
      [9, 10, 11],
    ],
  );
});

test("a working tree that reports nothing where 2.2.0 reports something has no time", async () => {
  await assert.rejects(
    timed((version) => (version === "2.2.0" ? 3 : 0)),
    /^Error: The working tree reported nothing on fixtures/,
  );
  const { found } = await timed((version) => (version === "2.2.0" ? 0 : 3));
  assert.match(
    report(found, "strict"),
    /Only the working tree found something/,
  );
});

test("a version that does not report the same in every round has no time", async () => {
  await assert.rejects(
    timed((version, before) =>
      version === "working tree" && before === 2 ? 1 : 3,
    ),
    /working tree on fixtures reported 3 findings, then 1/,
  );
});

test("the report has each round's ratio, and both ratios' median and range", () => {
  const timings = [timing([4, 4, 5, 4], [2, 3, 3, 2.4])];
  const whole = "Ratio of the whole time: median 0.60, range 0.50 to 0.75";
  const plugin =
    "Ratio without Biome's own time: median 0.55, range 0.43 to 0.71";
  // The one in bold is the one to read.
  const preset = report(timings, "strict");
  assert.ok(
    preset.includes(`**${whole}**`) && preset.includes(`\n${plugin}\n`),
  );
  const rules = report(timings, ["noFoo"]);
  assert.ok(rules.includes(`\n${whole}\n`) && rules.includes(`**${plugin}**`));
  assert.match(
    rules,
    /^\| 2 \| 4\.00 \| 3\.00 \| 0\.50 \| 0\.75 \| 0\.71 \|$/m,
  );
  assert.match(rules, /7 with 2\.2\.0, 7 with the working tree/);
});

const list = ["noFoo"];
/** Four rounds in which Biome alone takes 1 second. */
const added = (was: number, is: number[]) =>
  timing([was, was, was, was], is, { none: 1 });
const silent = timing(same, same, { reports: 0 });
const off = (count: number) => [
  ...Array(8 - count).fill(4),
  ...Array(count).fill(9),
];
for (const [name, timings, what, doubt] of [
  ["nothing found on one target", [timing(same, same), silent], list],
  ["nothing found at all", [silent, silent], list, /^neither version found/],
  [
    "the load at its limit",
    [timing(same, same, { busy: [0.1, 0.3] })],
    "strict",
  ],
  [
    "a load over its limit on one target",
    [timing(same, same), timing(same, same, { busy: [0.21] })],
    "strict",
    /^other programs used 21%/,
  ],
  [
    "a load that is no number",
    [timing(same, same, { busy: [Number.NaN] })],
    "strict",
    /used an unknown part/,
  ],
  ["too few rounds", [timing([4], [4])], "strict", /^1 rounds are too few/],
  ["a slow round within the limit", [timing(same, [4, 4, 4, 4.39])], "strict"],
  ["a slow round", [timing(same, [4, 4, 4, 4.41])], "strict", /too far apart/],
  ["a fast round", [timing(same, [4, 4, 4, 3.59])], "strict", /too far apart/],
  ["one of eight rounds far off", [timing(Array(8).fill(4), off(1))], "strict"],
  [
    "two of eight rounds far off",
    [timing(Array(8).fill(4), off(2))],
    "strict",
    /too far apart/,
  ],
  // The whole times agree within 5%, and what the rules add does not.
  [
    "an unstable list, as a preset",
    [added(1.3, [1.3, 1.3, 1.3, 1.36])],
    "strict",
  ],
  [
    "an unstable list",
    [added(1.3, [1.3, 1.3, 1.3, 1.36])],
    list,
    /too far apart/,
  ],
  ["rules that add 9%", [added(1.09, same)], list, /is too small to measure/],
  ["rules that add 11%", [added(1.11, [1.11, 1.11, 1.11, 1.11])], list],
  ["rules that now add 9%", [added(3, [1.09, 1.09, 1.09, 1.5])], list],
] as [string, Timing[], string | string[], RegExp?][]) {
  test(`${name}: ${doubt ? "not trusted" : "trusted"}`, () => {
    assert.match(doubts(timings, what).join(), doubt ?? /^$/);
    assert.match(
      report(timings, what),
      doubt ? /DO NOT TRUST these numbers/ : /quiet enough to trust/,
    );
  });
}

test("the ratio without Biome's own time is in words when it would be noise", () => {
  const text = (was: number, is: number) =>
    report([added(was, [is, is, is, is])], list);
  assert.match(text(1.09, 1.5), /own time: too small to measure\*\*/);
  assert.match(
    text(3, 1.09),
    /own time: the working tree adds less than 10% to/,
  );
  assert.match(text(3, 1.11), /own time: median 0\.0[56], /);
  // The median counts, not a single round.
  const oneLow = timing([3, 3, 3, 1.05], [1.5, 1.5, 1.5, 1.05], { none: 1 });
  assert.match(report([oneLow], list), /own time: median 0\.25, /);
});

test("the command takes a preset or rules, and a number of rounds", () => {
  assert.deepEqual(parseArguments([]), { rounds: 4, what: "recommended" });
  assert.deepEqual(parseArguments(["--", "strict", "rounds=10"]), {
    rounds: 10,
    what: "strict",
  });
  assert.deepEqual(parseArguments(["noFoo", "noBar", "noFoo"]), {
    rounds: 4,
    what: ["noFoo", "noBar"],
  });
  for (const wrong of [
    ["strict", "noFoo"],
    ["--rounds", "3"],
    ["rounds=0"],
    ["round=3"],
  ]) {
    assert.throws(() => parseArguments(wrong), /^Error: Usage: npm run speed/);
  }
});

test("each large file has 8,000 or more lines, and nothing in it that `minimal` reports", async () => {
  const files = largeScripts();
  assert.ok(Object.keys(files).length > 1);
  for (const [name, text] of Object.entries(files)) {
    assert.ok(text.split("\n").length >= 8000, name);
  }
  const found = await lintProject(
    JSON.stringify({ extends: ["biome-plugin-suitescript/configs/minimal"] }),
    files,
  );
  // A syntax error would be reported here too.
  assert.deepEqual(found, []);
});

const versions: Version[] = ["2.2.0", "working tree", "no plugin"];
/** What each version reports on one file with two log calls that have no title, and a toSource(). */
async function reports(
  options: Pick<Parameters<typeof project>[0], "base" | "head" | "what"> & {
    renames?: Map<string, string>;
  },
  dir = folder({}),
) {
  mkdirSync(join(dir, "some"));
  writeFileSync(
    join(dir, "some/a.js"),
    'define(["N/log"], (log) => {\n  log.audit({ details: "x" });\n  log.debug({ details: "x" });\n  log.toSource();\n});\n',
  );
  const lint = await project({ ...options, dir });
  // One at a time: these runs take no place in the limit that lint() keeps.
  const runs: Run[] = [];
  for (const version of versions) runs.push(await lint(version, "some"));
  assert.ok(runs.every(({ seconds }) => seconds > 0));
  return runs.map((run) => run.reports);
}

test("a preset is linted with each version's config, and without the plugin", async (t) => {
  // The config names its rules' files by path, as the real ones do.
  const reporting = (...callees: string[]) => {
    const names = callees.map((_, i) => `noCall${i}`);
    const dir = builtPackage(
      Object.fromEntries(
        names.map((name, i) => [name, [`${callees[i]}`, "No."]]),
      ),
    );
    const plugins = names.map((name) => ({
      path: `../dist/${name}.js`,
      resolutionKind: "config",
    }));
    writeFileSync(
      join(dir, "configs/strict.json"),
      JSON.stringify({ linter: { rules: { preset: "none" } }, plugins }),
    );
    return dir;
  };
  const base = reporting("log.audit");
  const head = reporting("log.audit", "log.debug");
  const { mock } = t.mock.method(console, "log", () => {});
  assert.deepEqual(await reports({ base, head, what: "strict" }), [1, 2, 0]);
  assert.equal(mock.callCount(), 0);
  // The note that the native rules are not the same.
  writeFileSync(join(head, "configs/strict.json"), "{}");
  await project({ base, dir: folder({}), head, what: "strict" });
  assert.match(String(mock.calls[0]?.arguments[0]), /not those of 2\.2\.0/);
});

test("a list of rules is linted as one bundle with those alone, from the real packages", async () => {
  requireBuild();
  const head = fileURLToPath(new URL("../", import.meta.url));
  const base = join(head, "node_modules/biome-plugin-suitescript-2.2.0");
  const dir = folder({});
  const what = ["requireLogTitle", "noToSource"];
  assert.deepEqual(await reports({ base, head, what }, dir), [3, 3, 0]);
  for (const version of ["2.2.0", "working tree"]) {
    const config = readFileSync(join(dir, `${version}.json`), "utf8");
    assert.deepEqual(JSON.parse(config).plugins, [`./${version}.js`]);
  }
  await assert.rejects(
    reports({ base, head, what: ["requireLogTitle", "noFoo"] }),
    /^Error: 2\.2\.0 has no noFoo/,
  );
  // The old name of a renamed rule is the one bundled from 2.2.0: here, another rule's.
  assert.deepEqual(
    await reports({
      base,
      head,
      renames: new Map([["requireLogTitle", "noToSource"]]),
      what: ["requireLogTitle"],
    }),
    [1, 2, 0],
  );
});
