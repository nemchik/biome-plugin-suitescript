// The `minimal` preset's policy (ADR 0016, docs/rule-priority.md "Severity and
// presets"): each rule reports only verified unrunnable code, so it is `error`
// everywhere and names at least one results page. The levels are what Biome reports
// for the rule on its case fixtures, so a case must reach each path that reports.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { levelsOf } from "../scripts/rule-runs.ts";
import { PRESETS, VERIFICATIONS } from "../scripts/rule-sources.ts";

const resultsDir = new URL("../docs/verification/results/", import.meta.url);

test("minimal is not empty", () => {
  assert.ok(PRESETS.minimal.length > 0);
});

for (const name of PRESETS.minimal) {
  test(`${name}, in minimal, reports only errors`, async () => {
    assert.deepEqual(
      (await levelsOf(name)).filter((level) => level !== "error"),
      [],
      `${name} reports a level other than error`,
    );
  });

  test(`${name}, in minimal, names a results page that exists`, () => {
    const pages = VERIFICATIONS[name] ?? [];
    assert.ok(pages.length > 0, `${name} names no verification`);
    for (const page of pages) {
      assert.ok(
        existsSync(new URL(`${page}.md`, resultsDir)),
        `${name}: docs/verification/results/${page}.md does not exist`,
      );
    }
  });
}
