// The rules that read a define's module scope must not slow down on a long call chain
// there (#346). This counts the syntax nodes they read, not the time: the count is the
// same on every machine and under any load.
import assert from "node:assert/strict";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { lintProject } from "../scripts/diagnostics.ts";

const reporter = fileURLToPath(
  new URL("reporters/module-scope-work.ts", import.meta.url),
).replace(/\\/g, "/");

/** The nodes each function reads on a Suitelet with a chain of `calls` calls at module scope. */
async function work(calls: number): Promise<Record<string, number>> {
  const source = `/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["N/https"], (https) => {
  const all = https.get.promise({ url: "/" })${".then((r) => r)".repeat(calls)};
  const onRequest = () => all;
  return { onRequest };
});
`;
  const found = await lintProject(JSON.stringify({ plugins: [reporter] }), {
    "chain.js": source,
  });
  return Object.fromEntries(
    found.flatMap(({ message }) => {
      const [, name, findings, nodes] =
        /^(\w+) found (\d+), read (\d+) nodes$/.exec(message) ?? [];
      if (!name) return [];
      assert.notEqual(findings, "0", `${name} finds the chain's calls`);
      return [[name, Number(nodes)]];
    }),
  );
}

test("a module-scope call chain four times as long is not cubic work", async (t) => {
  const [short, long] = await Promise.all([work(8), work(32)]);
  for (const name of ["moduleScopeApiFindings", "moduleScopeCalls"]) {
    const [a = 0, b = 0] = [short[name], long[name]];
    t.diagnostic(`${name} reads ${a} nodes, then ${b}`);
    // Four times the calls are 4 times the work when it is linear, 16 when it is
    // quadratic and 64 when it is cubic.
    assert.ok(a > 0 && b < 16 * a, `${name} reads ${a} nodes, then ${b}`);
  }
});
