import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { RULES } from "../scripts/rule-sources.ts";
import { nativeRules } from "./helpers.ts";

const known = new Set([
  ...Object.keys(RULES),
  ...Object.values(nativeRules()).flat(),
]);

/** Names that look like a rule's: a TypeScript compiler option and two ESLint rule options. */
const NOT_RULES = ["noUnusedLocals", "requireDetails", "requireTitle"];

for (const file of [
  "README.md",
  "docs/adopting-in-an-existing-project.md",
  "docs/how-rules-work.md",
  "docs/migrating-from-eslint.md",
]) {
  test(`every rule ${file} names exists, in this plugin or in Biome`, () => {
    const text = readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
    // Biome's rules also start with `use`. The lookbehind skips the end of a longer name.
    const named = text.match(/(?<!\w)(?:no|prefer|require|use)[A-Z]\w*/g) ?? [];
    assert.ok(named.length > 0, `${file} names no rule`);
    assert.deepEqual(
      [...new Set(named)].filter(
        (name) => !known.has(name) && !NOT_RULES.includes(name),
      ),
      [],
    );
  });
}
