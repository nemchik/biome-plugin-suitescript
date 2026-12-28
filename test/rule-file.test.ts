// A rule in one file, taken apart (scripts/rule-file.ts): its check ships, its data does not.
import assert from "node:assert/strict";
import { test } from "node:test";
import { splitRule } from "../scripts/rule-file.ts";

const IMPORTS = 'import { defineRule } from "../lib/file.ts";\n';
const CHECK =
  "\n// The evidence.\nexport const noFoo = defineRule({ run() {} });\n";

test("the check is the file as it would be without its data", () => {
  const { check, data } = splitRule(
    "noFoo.ts",
    `${IMPORTS}import { owasp } from "../../scripts/sources.ts";\n${CHECK}\n// Verified in a-page.md.\nexport default { sources: [owasp()] };\n`,
  );
  assert.equal(check, IMPORTS + CHECK);
  assert.equal(
    data,
    '\nimport { owasp } from "../../scripts/sources.ts";\n\n// Verified in a-page.md.\nexport default { sources: [owasp()] };',
  );
});

test("the data can come before the check", () => {
  const { check } = splitRule(
    "noFoo.ts",
    `${IMPORTS}\nexport default { sources: [] };\n${CHECK}`,
  );
  assert.equal(check, `${IMPORTS}${CHECK}`);
});

test("a file without a default export has no data and keeps its text", () => {
  assert.deepEqual(splitRule("noFoo.ts", IMPORTS + CHECK), {
    check: IMPORTS + CHECK,
    data: undefined,
  });
});
