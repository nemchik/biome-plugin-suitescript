// The rules that read a define's module scope must not slow down on a long call chain
// there (#346). In a file of its own, outside any concurrent describe, so that no other
// Biome run of this process shares its time.
import assert from "node:assert/strict";
import { test } from "node:test";
import { lintProject } from "../scripts/diagnostics.ts";
import { rule } from "./helpers.ts";

/** The time one rule takes on a Suitelet with a chain of `calls` calls at module scope, in ms. */
async function time(name: string, calls: number): Promise<number> {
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
  const start = performance.now();
  await lintProject(JSON.stringify({ plugins: rule(name) }), {
    "chain.js": source,
  });
  return performance.now() - start;
}

for (const name of [
  "noModuleScopeApiCalls",
  "noModuleScopeInit",
  "noRefusedModuleScopeCalls",
]) {
  test(`${name} takes about as long on a module-scope chain of 50 calls as on one of 2`, async (t) => {
    // Both runs are mostly Biome starting, on any machine, so their ratio holds under load:
    // about 1. With cubic time it was over 100.
    const short = await time(name, 2);
    const long = await time(name, 50);
    t.diagnostic(`2 calls: ${short.toFixed()} ms, 50: ${long.toFixed()} ms`);
    assert.ok(
      long < 20 * short,
      `50 calls took ${long.toFixed()} ms, 2 calls ${short.toFixed()} ms`,
    );
  });
}
