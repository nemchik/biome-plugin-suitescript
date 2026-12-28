// Waits until npm serves the version in package.json, then installs it in an empty folder and
// lints with it, as a consumer would (scripts/try-package.ts). The Release workflow runs it after
// `npm publish`, because npm accepts a package minutes before anyone can install it.
// It publishes nothing. docs/maintaining.md says what to do when it fails.
import { readFileSync } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";
import { PACKAGE, tryOut } from "./try-package.ts";

const REGISTRY = "https://registry.npmjs.org";

/** Why npm cannot install the version as `latest` yet, or undefined when it can. */
async function whyNotServed(
  version: string,
  registry: string,
): Promise<string | undefined> {
  try {
    const response = await fetch(`${registry}/${PACKAGE}`, {
      // The document `npm install` reads. npm caches it apart from the others, such as the
      // version's own URL, so those can be ahead of it.
      headers: { accept: "application/vnd.npm.install-v1+json" },
      signal: AbortSignal.timeout(30_000),
    });
    if (!response.ok) return `it answers HTTP ${response.status}`;
    const { "dist-tags": tags, versions } = (await response.json()) as {
      "dist-tags": { latest: string };
      versions: Record<string, unknown>;
    };
    const has = Object.hasOwn(versions, version);
    if (has && tags.latest === version) return undefined;
    return `it has ${has ? "" : "no "}version ${version}, and latest is ${tags.latest}`;
  } catch (error) {
    // fetch says only "fetch failed"; its cause says why.
    const { cause } = error as { cause?: { code?: string } };
    return `the request failed: ${error}${cause ? ` (${cause.code ?? cause})` : ""}`;
  }
}

/** Resolves when npm serves the version and `latest` points to it. Rejects after the limit. */
export async function waitUntilServed(
  version: string,
  { everyMs = 15_000, limitMs = 20 * 60_000, registry = REGISTRY } = {},
): Promise<void> {
  const end = Date.now() + limitMs;
  for (;;) {
    const reason = await whyNotServed(version, registry);
    if (!reason) return;
    if (Date.now() >= end) {
      throw new Error(
        `After ${limitMs / 60_000} minutes npm does not serve ${PACKAGE} ${version} as latest: ${reason}.`,
      );
    }
    console.log(`Not yet: ${reason}.`);
    await sleep(everyMs);
  }
}

async function main(): Promise<void> {
  const { version } = JSON.parse(
    readFileSync(new URL("../package.json", import.meta.url), "utf8"),
  ) as { version: string };
  try {
    await waitUntilServed(version);
    console.log(`npm serves ${PACKAGE} ${version} as latest.`);
    await tryOut(
      `npm install --save-dev --prefer-online ${PACKAGE}@${version} @biomejs/biome`,
    );
    console.log(`${PACKAGE} ${version} installs and works.`);
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    // The workflow sets this. A run started again skips the publish job.
    console.error(
      process.env.PUBLISH_RESULT === "success"
        ? `The publish itself succeeded: npm accepted ${version}, so do not publish it again.`
        : `This run did not publish ${version}. Look at the publish job of its first attempt.`,
    );
    console.error("docs/maintaining.md says what to do.");
    process.exitCode = 1;
  }
}

if (import.meta.main) await main();
