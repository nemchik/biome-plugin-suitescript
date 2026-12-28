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

test("a check that uses a name of the import that is cut fails, not one that only writes it", () => {
  const rule = (check: string) =>
    `import { owasp, safe } from "../../scripts/sources.ts";\n${check}\nexport default { sources: [owasp(), safe()] };\n`;
  assert.throws(
    () => splitRule("noFoo.ts", rule("export const noFoo = () => safe();")),
    /noFoo\.ts's check uses safe from scripts\/sources\.ts, which is not published/,
  );
  splitRule("noFoo.ts", rule('// Is it safe?\nexport const noFoo = "safe";'));
});

test("a member or a key with the name of a cut import is not a use of it", () => {
  const rule = (check: string) =>
    `import { safe } from "../../scripts/sources.ts";\nexport const noFoo = (o) => ${check};\nexport default { sources: [safe()] };\n`;
  for (const check of ["o.safe", "o?.safe()", "({ safe: o })"]) {
    splitRule("noFoo.ts", rule(check));
  }
  for (const check of ["o[safe]", "({ [safe]: o })", "({ safe })", "safe.o"]) {
    assert.throws(() => splitRule("noFoo.ts", rule(check)), /uses safe/, check);
  }
});

test("a check's own variable with the name of a cut import fails, and the message says to rename it", () => {
  assert.throws(
    () =>
      splitRule(
        "noFoo.ts",
        'import { safe } from "../../scripts/sources.ts";\nexport const noFoo = () => { const safe = 1; return safe; };\nexport default { sources: [safe()] };\n',
      ),
    /If it is a variable of the check's own, rename it\./,
  );
});

test("a check can hold a BigInt", () => {
  const check = "export const noFoo = 1n;";
  assert.equal(
    splitRule("noFoo.ts", `${check}\nexport default {};`).check,
    check,
  );
});
