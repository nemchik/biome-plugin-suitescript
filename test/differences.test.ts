// `npm run differences` (scripts/differences.ts): what the list covers and what fails, on
// tiny packages linted by Biome. The command itself runs on the real packages in CI.
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, test } from "node:test";
import { check, type Entry, load } from "../scripts/differences.ts";
import { builtPackage, folder, type Reports } from "./tiny-package.ts";

const reason = "#451";

type Rules = Record<string, Reports>;

/** What fails for these entries, all in one file of the list, when `was` became `is`. */
async function problems(
  was: string | Rules,
  is: string | Rules,
  ...entries: Entry[]
): Promise<string[]> {
  const built = (p: string | Rules) =>
    typeof p === "string" ? p : builtPackage(p);
  return check({
    base: built(was),
    // It calls log.debug on line 2, log.error on line 3 and log.audit on line 4.
    files: ["bad.js"],
    head: built(is),
    list: entries.map((entry) => ({ entry, file: "451.ts" })),
  });
}

const AUDIT: Rules = { noAudit: ["log.audit", "No audit."] };

describe("differences", { concurrency: true }, () => {
  test("with no difference an empty list passes", async () => {
    assert.deepEqual(await problems(AUDIT, AUDIT), []);
  });

  test("a report lost or gained fails with its rule, file and line, until its line is listed", async () => {
    const moved: Rules = { noAudit: ["log.debug", "No audit."] };
    assert.deepEqual(await problems(AUDIT, moved), [
      "not listed: noAudit gained bad.js:2 (warning: No audit.)",
      "not listed: noAudit lost bad.js:4 (warning: No audit.)",
    ]);
    assert.deepEqual(
      await problems(AUDIT, moved, {
        gained: { "bad.js": [2] },
        lost: { "bad.js": [4] },
        reason,
        rule: "noAudit",
      }),
      [],
    );
  });

  test("each line of an entry that no longer matches fails", async () => {
    assert.deepEqual(
      await problems(
        AUDIT,
        { noAudit: ["log.nothing", "No audit."] },
        { lost: { "bad.js": [3, 4] }, reason, rule: "noAudit" },
      ),
      ["no longer a difference: 451.ts: noAudit lost bad.js:3"],
    );
  });

  test("a changed severity and a changed message on one finding are listed apart", async () => {
    const changed: Rules = { noAudit: ["log.audit", "Avoid audit.", "error"] };
    const severity = { after: "error", before: "warning" } as const;
    const message = { after: "Avoid", before: "No" };
    assert.deepEqual(await problems(AUDIT, changed), [
      "not listed: noAudit severity bad.js:4 (warning -> error)",
      "not listed: noAudit message bad.js:4 (No audit. -> Avoid audit.)",
    ]);
    assert.deepEqual(
      await problems(AUDIT, changed, { reason, rule: "noAudit", severity }),
      ["not listed: noAudit message bad.js:4 (No audit. -> Avoid audit.)"],
    );
    assert.deepEqual(
      await problems(AUDIT, changed, {
        message,
        reason,
        rule: "noAudit",
        severity: { ...severity, at: { "bad.js": [4] } },
      }),
      [],
    );
    assert.deepEqual(
      await problems(AUDIT, AUDIT, { message, reason, rule: "noAudit" }),
      ["no longer a difference: 451.ts: noAudit message (No -> Avoid)"],
    );
  });

  test("a message entry covers only messages that differ in that part alone", async () => {
    assert.deepEqual(
      await problems(
        { noAudit: ["log.audit", "Missing option id."] },
        { noAudit: ["log.audit", "Required option type."] },
        {
          message: { after: "Required", before: "Missing" },
          reason,
          rule: "noAudit",
        },
      ),
      [
        "not listed: noAudit message bad.js:4 (Missing option id. -> Required option type.)",
        "no longer a difference: 451.ts: noAudit message (Missing -> Required)",
      ],
    );
  });

  test("a second report on a listed line, and one that only moved on its line", async () => {
    // `call` and `args` are two columns of line 4.
    const reports = (...found: string[]) => {
      const dir = builtPackage(AUDIT);
      writeFileSync(
        join(dir, "dist/noAudit.js"),
        `import { ast, defineRule, registerDiagnostic } from "@biomejs/runtime/plugin";
export const noAudit = defineRule({
  query: ast("JS_CALL_EXPRESSION"),
  run(node) {
    if (!node.text.startsWith("log.audit(")) return;
    const at = { args: node.arguments, call: node };
    ${found.join("\n    ")}
  },
});
`,
      );
      return dir;
    };
    const a = (at: string, level = "warning") =>
      `registerDiagnostic(at.${at}, "${level}", "A.");`;
    const b = (at: string, level = "warning") =>
      `registerDiagnostic(at.${at}, "${level}", "B.");`;
    assert.deepEqual(
      await problems(reports(a("call")), reports(a("args"))),
      [],
    );
    assert.deepEqual(
      await problems(reports(), reports(a("call"), b("args")), {
        gained: { "bad.js": [4] },
        reason,
        rule: "noAudit",
      }),
      ["not listed: noAudit gained bad.js:4 (warning: B.)"],
    );
    assert.deepEqual(
      await problems(
        reports(a("call"), b("args")),
        reports(b("args", "error")),
      ),
      [
        "not listed: noAudit lost bad.js:4 (warning: A.)",
        "not listed: noAudit severity bad.js:4 (warning -> error)",
      ],
    );
  });

  test("a lost report names its own rule when another gives the same message on the line", async () => {
    // noAudit reports the call and noCall its arguments, two columns of line 4.
    const both = (callee: string) => {
      const dir = builtPackage({
        noAudit: [callee, "Same."],
        noCall: ["log.audit", "Same."],
      });
      const file = join(dir, "dist/noCall.js");
      const code = readFileSync(file, "utf8");
      writeFileSync(file, code.replace("(node, ", "(node.arguments, "));
      return dir;
    };
    assert.deepEqual(await problems(both("log.audit"), both("log.nothing")), [
      "not listed: noAudit lost bad.js:4 (warning: Same.)",
    ]);
  });

  test("a file that the list leaves out is not linted", async () => {
    const changed: Rules = { noAudit: ["log.nothing", "No audit."] };
    const leftOut = { notLinted: "bad.js", reason: "#438: 2.2.0 fails on it" };
    assert.deepEqual(
      await check({
        base: builtPackage(AUDIT),
        files: ["bad.js", "native.js"],
        head: builtPackage(changed),
        list: [{ entry: leftOut, file: "438.ts" }],
      }),
      [],
    );
  });

  test("a file that is left out must exist, with a reason that can be looked up", async () => {
    assert.deepEqual(
      await problems(AUDIT, AUDIT, {
        notLinted: "no-such-file.js",
        reason: "It hangs.",
      }),
      [
        "451.ts: no-such-file.js needs a reason that names a results page or an issue (#451 is the spec)",
        "451.ts: no-such-file.js is not a fixture or a probe",
      ],
    );
  });

  test("a rule only one side has is one difference, whatever it reports", async () => {
    const other: Rules = { noDebug: ["log.debug", "No debug."] };
    assert.deepEqual(await problems(AUDIT, other), [
      "not listed: noDebug added",
      "not listed: noAudit removed",
      "not listed: noDebug joined strict",
    ]);
    assert.deepEqual(
      await problems(
        AUDIT,
        other,
        { added: true, joined: ["strict"], reason, rule: "noDebug" },
        { reason, removed: true, rule: "noAudit" },
      ),
      [],
    );
  });

  test("a renamed rule is compared with its old name, and entries for the old name still count", async () => {
    const renamed: Rules = { useAudit: ["log.debug", "No audit."] };
    const rename = { reason, renamedFrom: "noAudit", rule: "useAudit" };
    assert.deepEqual(await problems(AUDIT, renamed, rename), [
      "not listed: useAudit gained bad.js:2 (warning: No audit.)",
      "not listed: useAudit lost bad.js:4 (warning: No audit.)",
    ]);
    assert.deepEqual(
      await problems(AUDIT, renamed, rename, {
        gained: { "bad.js": [2] },
        lost: { "bad.js": [4] },
        reason,
        rule: "noAudit",
      }),
      [],
    );
    await assert.rejects(
      problems(AUDIT, AUDIT, rename),
      /noAudit=useAudit: the working tree has no rule useAudit/,
    );
  });

  test("a rule that joins or leaves a preset is one difference", async () => {
    const rules: Rules = { ...AUDIT, noDebug: ["log.debug", "No debug."] };
    const outside = builtPackage(rules, ["noAudit"]);
    assert.deepEqual(await problems(rules, outside), [
      "not listed: noAudit left strict",
    ]);
    assert.deepEqual(
      await problems(rules, outside, {
        left: ["strict"],
        reason,
        rule: "noAudit",
      }),
      [],
    );
    assert.deepEqual(
      await problems(outside, rules, {
        joined: ["strict"],
        reason,
        rule: "noAudit",
      }),
      [],
    );
  });

  test("an entry needs something it covers, and a reason that can be looked up", async () => {
    assert.deepEqual(
      await problems(
        AUDIT,
        AUDIT,
        { reason, rule: "noAudit" },
        { reason: "It is better.", removed: true, rule: "noAudit" },
        {
          reason: "docs/verification/results/no-such-page.md",
          removed: true,
          rule: "noAudit",
        },
      ),
      [
        "451.ts: noAudit covers nothing: say what changed",
        "451.ts: noAudit needs a reason that names a results page or an issue (#451 is the spec)",
        "451.ts: noAudit has a reason that names a missing page, docs/verification/results/no-such-page.md",
        "no longer a difference: 451.ts: noAudit removed",
        "no longer a difference: 451.ts: noAudit removed",
      ],
    );
  });
});

test("the list is every file in its folder, and empty without one", async () => {
  const entry = `{ added: true, reason: "#1", rule: "noA" }`;
  const dir = folder({
    "1-a.ts": `export default [${entry}];`,
    "2-b.ts": `export default [${entry}, ${entry}];`,
  });
  assert.deepEqual(
    (await load(dir)).map(({ file }) => file),
    ["1-a.ts", "2-b.ts", "2-b.ts"],
  );
  assert.deepEqual(await load(`${dir}/none`), []);
});
