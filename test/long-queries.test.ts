// A rule that reads a SuiteQL query must not take the square of its length. `String.split`
// with a regular expression does in Biome's plugin runtime, though not in Node, so only a run
// in Biome shows it. What the rules read is a string, whose work cannot be counted as
// test/file-memory.test.ts counts nodes, so this one is timed: inside the rule, so waiting for
// a Biome process does not count, and with a limit far from both sides. When this was
// written each query took 0.6 seconds at most, and with `split` 22 to 70, except the nested
// one, which was never slow.
// The comment starts that do not end took 46 seconds when each one looked for its end, and no
// time since. Comments that do end still take the square of their number: 20,000 took 2 seconds.
import assert from "node:assert/strict";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { lintProject } from "../scripts/diagnostics.ts";

const LIMIT_MS = 10_000;

const UNION = "SELECT id FROM customer UNION SELECT id FROM vendor";
const FETCH = "FETCH FIRST 10 ROWS ONLY";

const QUERIES: [name: string, sql: string, reported?: false][] = [
  [
    "40,000 characters without parentheses",
    `SELECT ${"abcdefgh, ".repeat(4000)}id FROM customer UNION SELECT id FROM vendor ${FETCH}`,
  ],
  [
    "2,000 branches",
    `${"SELECT id FROM customer UNION ALL ".repeat(2000)}SELECT id FROM vendor ${FETCH}`,
  ],
  [
    "4,000 pairs of parentheses",
    `SELECT id FROM customer WHERE ${"f(id) = 1 AND ".repeat(4000)}id > 1 UNION SELECT id FROM vendor ${FETCH}`,
  ],
  [
    "3,000 nested pairs of parentheses",
    `SELECT id FROM customer WHERE ${"(id > 1 AND ".repeat(3000)}id > 1${")".repeat(3000)} UNION SELECT id FROM vendor ${FETCH}`,
  ],
  [
    "2,000 unions in parentheses, each with a FETCH",
    `SELECT id FROM customer WHERE ${`id IN (${UNION} ${FETCH}) AND `.repeat(2000)}id > 1 UNION SELECT id FROM vendor ${FETCH}`,
  ],
  [
    "60,000 starts of a comment that does not end",
    `SELECT id FROM customer ${"/* ".repeat(60_000)}`,
    false,
  ],
];

test("a long SuiteQL query is read in a time that grows with its length", async (t) => {
  const path = fileURLToPath(
    new URL("reporters/long-queries.ts", import.meta.url),
  ).replace(/\\/g, "/");
  const files = Object.fromEntries(
    QUERIES.map(([, sql], i) => [
      `${i}.js`,
      `/**\n * @NApiVersion 2.1\n */\ndefine(["N/query"], (query) => () => query.runSuiteQL("${sql}"));\n`,
    ]),
  );
  const found = await lintProject(
    JSON.stringify({ linter: { rules: { preset: "none" } }, plugins: [path] }),
    files,
  );
  for (const [i, [name, , reported = true]] of QUERIES.entries()) {
    await t.test(name, () => {
      const here = found.filter((d) => d.file === `${i}.js`);
      assert.equal(
        here.some((d) => /^A FETCH directly after/.test(d.message)),
        reported,
        "noSuiteQLFetchAfterUnion reports the query, or not, as before",
      );
      const times = here.flatMap(
        (d) => /^(\d+) ms$/.exec(d.message)?.[1] ?? [],
      );
      assert.ok(times.length > 0, "the rules were timed");
      const slowest = Math.max(...times.map(Number));
      assert.ok(slowest < LIMIT_MS, `it took ${slowest} ms`);
    });
  }
});
