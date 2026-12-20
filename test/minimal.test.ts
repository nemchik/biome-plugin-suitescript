// The `minimal` preset's policy (ADR 0016, docs/rule-priority.md "Severity and
// presets"): each rule reports only verified unrunnable code, so it is `error`
// everywhere and names at least one results page.
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { PRESETS, VERIFICATIONS } from "../scripts/rule-sources.ts";

const rulesDir = new URL("../src/rules/", import.meta.url);
const resultsDir = new URL("../docs/verification/results/", import.meta.url);

/** Every level a rule's source reports with. */
function levels(name: string): string[] {
  const file = readdirSync(rulesDir).find((f) => f.split(".")[0] === name);
  assert.ok(file, `no rule file for ${name}`);
  const text = readFileSync(new URL(file, rulesDir), "utf8");
  if (file.endsWith(".grit")) {
    return [...text.matchAll(/severity="(\w+)"/g)].map((m) => m[1] ?? "");
  }
  return [...text.matchAll(/registerDiagnostic\(\s*[^,]+,\s*"(\w+)"/g)].map(
    (m) => m[1] ?? "",
  );
}

test("minimal is not empty", () => {
  assert.ok(PRESETS.minimal.length > 0);
});

for (const name of PRESETS.minimal) {
  test(`${name}, in minimal, reports only errors`, () => {
    const found = levels(name);
    assert.ok(found.length > 0, `${name} reports nothing`);
    assert.deepEqual(
      found.filter((level) => level !== "error"),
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
