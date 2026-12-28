// scripts/try-release.ts, which the Release workflow runs after `npm publish`. The wait is
// tested against a small registry on this machine. Installing the release needs the real one,
// so here the bad script is linted with this checkout: a rule that stops reporting it, or says
// it in other words, fails here and not after a publish.
import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { type TestContext, test } from "node:test";
import { lintProject } from "../scripts/diagnostics.ts";
import { BAD_SCRIPT, EXPECTED, PACKAGE } from "../scripts/try-package.ts";
import { waitUntilServed } from "../scripts/try-release.ts";

/** A registry that gives these answers in order, and then the last one again and again. */
async function registry(t: TestContext, answers: (object | number)[]) {
  const asked: (string | undefined)[] = [];
  const server = createServer((request, response) => {
    const answer = answers[Math.min(asked.length, answers.length - 1)];
    asked.push(request.url);
    if (typeof answer === "number") response.writeHead(answer).end("{}");
    else response.end(JSON.stringify(answer));
  });
  await new Promise<void>((resolve) =>
    server.listen(0, "127.0.0.1", () => resolve()),
  );
  t.after(() => server.close());
  const { port } = server.address() as AddressInfo;
  return { asked, url: `http://127.0.0.1:${port}` };
}

/** What a registry answers when `latest` is this version and it has these. */
const serves = (latest: string, ...versions: string[]) => ({
  "dist-tags": { latest },
  versions: Object.fromEntries(versions.map((version) => [version, {}])),
});

test("the wait ends when npm has the version and latest points to it, not before", async (t) => {
  const { asked, url } = await registry(t, [
    serves("1.1.1", "1.1.1"),
    503,
    serves("1.1.1", "1.1.1", "2.0.0"),
    serves("2.0.0", "1.1.1", "2.0.0"),
  ]);
  await waitUntilServed("2.0.0", {
    everyMs: 1,
    limitMs: 60_000,
    registry: url,
  });
  assert.deepEqual(asked, Array(4).fill("/biome-plugin-suitescript"));
});

test("the wait fails after the time limit and says what npm still serves", async (t) => {
  const behind = await registry(t, [serves("1.1.1", "1.1.1")]);
  await assert.rejects(
    waitUntilServed("2.0.0", { everyMs: 1, limitMs: 20, registry: behind.url }),
    /does not serve biome-plugin-suitescript 2\.0\.0.*it has no version 2\.0\.0, and latest is 1\.1\.1/,
  );
  const down = await registry(t, [503]);
  await assert.rejects(
    waitUntilServed("2.0.0", { everyMs: 1, limitMs: 20, registry: down.url }),
    /HTTP 503/,
  );
  const gone = createServer().listen(0, "127.0.0.1");
  await once(gone, "listening");
  const { port } = gone.address() as AddressInfo;
  gone.close();
  await once(gone, "close");
  await assert.rejects(
    waitUntilServed("2.0.0", {
      everyMs: 1,
      limitMs: 20,
      registry: `http://127.0.0.1:${port}`,
    }),
    /ECONNREFUSED/,
  );
});

test("the bad script gets the expected findings from this checkout", async () => {
  const config = JSON.stringify({
    extends: [`${PACKAGE}/configs/recommended`],
  });
  const found = await lintProject(config, { "bad.js": BAD_SCRIPT });
  for (const text of EXPECTED) {
    assert.ok(
      found.some((d) => d.message.includes(text)),
      JSON.stringify(found),
    );
  }
});
