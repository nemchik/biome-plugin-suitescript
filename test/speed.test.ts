// `npm run speed` (scripts/speed.ts): the turns, what is refused as a time, what the numbers
// say, and one real run of Biome for a preset and for a list of rules. No test looks at how
// fast anything is: the command is run by hand.
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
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
  type Result,
  type Run,
  report,
  time,
  type Version,
} from "../scripts/speed.ts";
import { builtPackage, folder } from "./tiny-package.ts";

/** A result of one target, with these seconds in each round. */
const result = (
  was: number[],
  is: number[],
  busy = [0.05],
  reports = 7,
): Result => {
  const runs = (all: number[]) => all.map((seconds) => ({ reports, seconds }));
  return {
    busy,
    timings: [
      {
        runs: {
          "2.2.0": runs(was),
          "no plugin": runs(was.map(() => 0.5)),
          "working tree": runs(is),
        },
        target: "fixtures",
      },
    ],
  };
};

/** Times one target with made-up runs: what each version reports, given how often it ran before. */
async function timed(
  reports: (version: Version, before: number) => number,
  rounds = 2,
) {
  const turns: Version[] = [];
  const found = await time({
    busy: async () => 0,
    lint: async (version) => {
      const before = turns.filter((turn) => turn === version).length;
      turns.push(version);
      return { reports: reports(version, before), seconds: turns.length };
    },
    rounds,
    targets: ["fixtures"],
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
    found.timings[0]?.runs[version].map((run) => run.seconds);
  assert.deepEqual(seconds("2.2.0"), [4, 9]);
  assert.deepEqual(seconds("working tree"), [5, 8]);
});

test("a version that reports nothing where the other reports something has no time", async () => {
  await assert.rejects(
    timed((version) => (version === "2.2.0" ? 3 : 0)),
    /^Error: working tree reported nothing on fixtures/,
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

test("the report has each round's ratio, their median and range, and what Biome takes alone", () => {
  const text = report(result([4, 4, 5, 4], [2, 3, 3, 2.4]));
  assert.match(text, /\*\*Ratio: median 0\.60, range 0\.50 to 0\.75\*\*/);
  assert.match(text, /^\| 2 \| 4\.00 \| 3\.00 \| 0\.75 \|$/m);
  assert.match(
    text,
    /Biome takes with no plugin, 0\.50 s\. Without it the median ratio is 0\.55/,
  );
  assert.match(text, /7 with 2\.2\.0, 7 with the working tree/);
});

test("a run where neither version found anything is not trusted", () => {
  const same = [4, 4, 4, 4];
  assert.match(
    doubts(result(same, same, [0], 0)).join(),
    /^neither version found anything on fixtures/,
  );
});

test("the numbers are trusted on a quiet computer with ratios that agree", () => {
  // With eight rounds, one far off does not count.
  const quiet = result(
    Array(8).fill(4),
    [4, 4.1, 3.9, 4, 4, 4, 4, 9],
    [0.1, 0.25],
  );
  assert.deepEqual(doubts(quiet), []);
  assert.match(report(quiet), /on average between the runs, at most 25%/);
  assert.match(report(quiet), /quiet enough to trust/);
});

test("the numbers are not trusted on a busy computer, with ratios far apart, or after few rounds", () => {
  const same = [4, 4, 4, 4];
  const busy = result(same, same, [0.1, 0.5]);
  assert.match(doubts(busy).join(), /^other programs used 30%/);
  assert.match(report(busy), /DO NOT TRUST these numbers:\*\* other programs/);
  assert.match(
    doubts(result(same, [4, 4, 4, 5])).join(),
    /^the ratios on fixtures are too far apart/,
  );
  assert.match(doubts(result([4], [4])).join(), /^1 rounds are too few/);
});

test("the command takes a preset or rules, and a number of rounds", () => {
  assert.deepEqual(parseArguments([]), { rounds: 4, what: "recommended" });
  assert.deepEqual(parseArguments(["--", "strict", "rounds=10"]), {
    rounds: 10,
    what: "strict",
  });
  assert.deepEqual(parseArguments(["noFoo", "noBar"]), {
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
/** What each version reports on one file with two log calls that have no title. */
async function reports(
  options: Pick<Parameters<typeof project>[0], "base" | "head" | "what"> & {
    renames?: Map<string, string>;
  },
) {
  const dir = folder({});
  mkdirSync(join(dir, "some"));
  writeFileSync(
    join(dir, "some/a.js"),
    'define(["N/log"], (log) => {\n  log.audit({ details: "x" });\n  log.debug({ details: "x" });\n});\n',
  );
  const lint = await project({ ...options, dir });
  // One at a time: these runs take no place in the limit that lint() keeps.
  const runs: Run[] = [];
  for (const version of versions) runs.push(await lint(version, "some"));
  assert.ok(runs.every(({ seconds }) => seconds > 0));
  return runs.map((run) => run.reports);
}

test("a preset is linted with each version's config, and without the plugin", async () => {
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
  assert.deepEqual(await reports({ base, head, what: "strict" }), [1, 2, 0]);
});

test("a list of rules is linted with those alone, from the real packages", async () => {
  requireBuild();
  const head = fileURLToPath(new URL("../", import.meta.url));
  const base = join(head, "node_modules/biome-plugin-suitescript-2.2.0");
  assert.deepEqual(
    await reports({ base, head, what: ["requireLogTitle"] }),
    [2, 2, 0],
  );
  await assert.rejects(
    reports({ base, head, what: ["requireLogTitle", "noFoo"] }),
    /^Error: 2\.2\.0 has no noFoo/,
  );
  // The old name of a renamed rule is the one looked up in 2.2.0.
  const renames = new Map([["requireLogTitle", "noFoo"]]);
  await assert.rejects(
    reports({ base, head, renames, what: ["requireLogTitle"] }),
    /^Error: 2\.2\.0 has no noFoo/,
  );
});
