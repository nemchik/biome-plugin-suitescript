import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";

for (const folder of ["src/facts", "src/lib"]) {
  test(`${folder}/README.md lists every module once, and only modules that exist`, () => {
    const dir = new URL(`../${folder}/`, import.meta.url);
    const listed = readFileSync(new URL("README.md", dir), "utf8")
      .split(/\r?\n/)
      .flatMap((line) => /^- ((?:`[\w-]+\.ts`(?:, )?)+):/.exec(line)?.[1] ?? [])
      .flatMap((names) => names.match(/[\w-]+\.ts/g) ?? []);
    assert.deepEqual(
      listed.sort(),
      readdirSync(dir)
        .filter((file) => file.endsWith(".ts"))
        .sort(),
    );
  });
}
