import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";

const lib = new URL("../src/lib/", import.meta.url);

test("src/lib/README.md lists every helper module once, and only modules that exist", () => {
  const listed = readFileSync(new URL("README.md", lib), "utf8")
    .split(/\r?\n/)
    .flatMap((line) => /^- ((?:`[\w-]+\.ts`(?:, )?)+):/.exec(line)?.[1] ?? [])
    .flatMap((names) => names.match(/[\w-]+\.ts/g) ?? []);
  assert.deepEqual(
    listed.sort(),
    readdirSync(lib)
      .filter((file) => file.endsWith(".ts"))
      .sort(),
  );
});
