// A rule split for `minimal` and the rule it was split from report the two sides of one
// set of findings (docs/rule-priority.md, "Splitting a rule"): no finding reported by both,
// none dropped by both. Each pair's shared module decides the split once (src/lib/split.ts),
// and a reporter in test/split-pairs/<split>.ts reports all its findings with their verdict.
// The rules run from dist/, built by `npm test` (its pretest), and the reporters from
// src/; a dist/ older than src/ would compare two versions of the code, so the first test
// checks it is not.
import assert from "node:assert/strict";
import { readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import { type Diagnostic, lint } from "../scripts/diagnostics.ts";
import { CASES, EXAMPLES, SPLITS } from "../scripts/rule-sources.ts";
import { rule } from "./helpers.ts";

const reporters = fileURLToPath(new URL("split-pairs/", import.meta.url));
const reporter = (split: string) =>
  `${reporters.replace(/\\/g, "/")}${split}.ts`;

/**
 * Lines both rules of a pair report, known and awaiting a maintainer decision: two
 * different findings on one line, each reported by its own side, not one finding
 * reported twice. The test fails when a listed line is no longer reported by both, so
 * the entry is removed with the overlap.
 */
const KNOWN_OVERLAPS: Record<string, string[]> = {
  // One JSDoc block with `@NScriptType value` and a second `@NScriptType`: the refused
  // value is noUnsupportedScriptType's, the repeated tag requireScriptType's, and
  // both report the block.
  noUnsupportedScriptType: ["requireScriptType-second-tag.js:1"],
  // One JSDoc block with an invalid `@NApiVersion 3.0` and a second `@NApiVersion`: the
  // invalid value is requireValidApiVersion's, the repeated tag requireApiVersion's, and
  // both report the block.
  requireValidApiVersion: ["requireApiVersion-invalid-second-tag.js:1"],
};

/** The newest modification time of the files below `dir` with one of `extensions`. */
function newest(dir: string, extensions: string[], pick = Math.max): number {
  const times = readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile() && extensions.some((e) => f.name.endsWith(e)))
    .map((f) => statSync(join(f.parentPath, f.name)).mtimeMs);
  return times.length ? pick(...times) : 0;
}

test("the built rules in dist/ are newer than their sources", () => {
  const root = fileURLToPath(new URL("../", import.meta.url));
  const built = newest(join(root, "dist"), [".js"], Math.min);
  const source = newest(join(root, "src"), [".ts"]);
  assert.ok(
    built >= source,
    "dist/ is older than src/: run `npm run build` (npm test does) before this test",
  );
});

const line = (d: Diagnostic) => `${d.file}:${d.line}`;
const at = (found: Diagnostic[]) =>
  found.map((d) => `${line(d)}:${d.column}`).sort();

test("every split pair has a reporter, and every reporter a pair", () => {
  const files = readdirSync(reporters)
    .filter((f) => f !== "report.ts")
    .map((f) => f.replace(/\.ts$/, ""))
    .sort();
  assert.deepEqual(files, SPLITS.map(([, split]) => split).sort());
});

// Every test at once: lint() bounds how many Biome processes run.
describe("concurrent", { concurrency: true }, () => {
  for (const [original, split] of SPLITS) {
    test(`${original} and ${split} report the two sides of one split`, async () => {
      const fixtures = [
        ...new Set([
          ...[EXAMPLES[original], EXAMPLES[split]].filter(
            (f) => f !== undefined,
          ),
          ...CASES.filter(([name]) => name === original || name === split).map(
            ([, fixture]) => fixture,
          ),
        ]),
      ];
      const [kept, unrunnable, findings] = await Promise.all([
        lint(rule(original), fixtures),
        lint(rule(split), fixtures),
        lint([reporter(split)], fixtures),
      ]);

      const keptLines = new Set(kept.map(line));
      assert.deepEqual(
        [
          ...new Set(
            unrunnable.filter((d) => keptLines.has(line(d))).map(line),
          ),
        ],
        KNOWN_OVERLAPS[split] ?? [],
        `lines both ${original} and ${split} report`,
      );
      assert.deepEqual(
        at(kept),
        at(findings.filter((d) => d.message === "kept")),
        `${original} reports exactly the findings that are not unrunnable`,
      );
      assert.deepEqual(
        at(unrunnable),
        at(findings.filter((d) => d.message === "unrunnable")),
        `${split} reports exactly the unrunnable findings`,
      );
      assert.ok(
        kept.length > 0 && unrunnable.length > 0,
        `the fixtures of ${original} and ${split} show both sides of the split`,
      );
    });
  }
});
