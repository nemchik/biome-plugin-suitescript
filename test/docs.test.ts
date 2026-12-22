import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { pages } from "../scripts/rule-docs.ts";
import { UNCONFIRMED, VERIFICATIONS } from "../scripts/rule-sources.ts";

const dir = fileURLToPath(new URL("../docs/rules/", import.meta.url));
// Rendering the pages lints every rule fixture, so do it once and share it.
const all = await pages();

test("every plugin rule has a generated page and no page is left over (run npm run docs)", () => {
  assert.deepEqual(readdirSync(dir).sort(), Object.keys(all).sort());
});

test("the rule pages are up to date (run npm run docs)", () => {
  for (const [file, content] of Object.entries(all)) {
    assert.equal(
      readFileSync(dir + file, "utf8").replace(/\r\n/g, "\n"),
      content,
      `${file} is stale`,
    );
  }
});

test("each rule page says it is generated", () => {
  for (const file of readdirSync(dir)) {
    assert.match(
      readFileSync(dir + file, "utf8"),
      /^<!--\s+This page is generated\. Do not edit it by hand/,
      file,
    );
  }
});

test("a verification that did not confirm a rule is linked from its page, not marked verified", () => {
  const readme = readFileSync(new URL("../README.md", import.meta.url), "utf8");
  for (const [name, slugs] of Object.entries(UNCONFIRMED)) {
    const row = readme.split("\n").find((l) => l.startsWith(`| [\`${name}\`]`));
    assert.ok(row, `${name} has no README row`);
    for (const slug of slugs) {
      assert.ok(
        existsSync(
          new URL(`../docs/verification/results/${slug}.md`, import.meta.url),
        ),
        `${slug} has no results page`,
      );
      assert.ok(
        !VERIFICATIONS[name]?.includes(slug),
        `${name} lists ${slug} as both verified and not confirmed`,
      );
      assert.match(
        all[`${name}.md`] ?? "",
        new RegExp(`- Tested, not confirmed: \\[${slug}\\]`),
        `${name}'s page does not link ${slug}`,
      );
      assert.ok(
        !row.includes(slug),
        `the README row for ${name} cites ${slug}`,
      );
    }
  }
});
