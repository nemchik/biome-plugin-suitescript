// The rules that read a define's module scope must not slow down on a long call chain
// there (#346), nor those that resolve a receiver's module in a long file. This counts the
// syntax nodes or the characters they read, not the time: the count is the same on every
// machine and under any load.
import assert from "node:assert/strict";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { lintProject } from "../scripts/diagnostics.ts";

const path = (name: string) =>
  fileURLToPath(new URL(`reporters/${name}.ts`, import.meta.url)).replace(
    /\\/g,
    "/",
  );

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
  const found = await lintProject(
    JSON.stringify({ plugins: [path("module-scope-work")] }),
    {
      "chain.js": source,
    },
  );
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

/** The characters `moduleOfReceiver` reads for each receiver, beside `lines` other lines. */
async function characters(lines: number) {
  const source = `define(["N/record"], (record) => {
  const onRequest = (context) => {
    const local = {};
    local.first();
    context.second();
    record.load({});
    record.load({});
${"    unrelated(1234567890);\n".repeat(lines)}  };
  return { onRequest };
});
`;
  const found = await lintProject(
    JSON.stringify({ plugins: [path("module-calls-work")] }),
    { "long.js": source },
  );
  const read = found.flatMap(({ message }) => {
    const [, name, module, count] =
      /^(\w+) is (\S+), read (\d+) characters$/.exec(message) ?? [];
    return name ? [{ count: Number(count), module, name }] : [];
  });
  assert.deepEqual(
    read.map(({ module, name }) => `${name} ${module}`),
    [
      "local undefined",
      "context undefined",
      "record N/record",
      "record N/record",
    ],
  );
  return { length: source.length, read };
}

test("resolving a receiver's module does not read the whole file for a local name", async (t) => {
  const [short, long] = await Promise.all([characters(10), characters(1000)]);
  const grown = long.length - short.length;
  for (const [i, { count, name }] of long.read.entries()) {
    const more = count - (short.read[i]?.count ?? 0);
    t.diagnostic(`${name} reads ${count} characters, ${more} for the length`);
    // A module's name asks once whether the file has its own `define` (hasOwnDefine).
    assert.ok(more <= (name === "record" ? grown : 0), `${name} reads ${more}`);
  }
});
