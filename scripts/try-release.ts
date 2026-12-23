// Waits until npm serves the version in package.json, then installs it in an empty folder and
// lints a bad script with it, as a consumer would. The Release workflow runs it after
// `npm publish`, because npm accepts a package minutes before anyone can install it.
// It publishes nothing. docs/maintaining.md says what to do when it fails.
import { execSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

const PACKAGE = "biome-plugin-suitescript";
const REGISTRY = "https://registry.npmjs.org";

export const CONFIG = JSON.stringify({
  extends: [`${PACKAGE}/configs/recommended`],
  root: true,
});
export const BAD_SCRIPT = `/**
 * @NApiVersion 2.1
 */
define(["N/nope"], (nope) => ({ run: () => nope.run() }));
`;
/** Part of what the plugin reports on {@link BAD_SCRIPT}. */
export const EXPECTED = "NetSuite has no module 'N/nope'";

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

/** Installs the version from npm in an empty folder and throws unless it reports the bad script. */
function tryOut(version: string): void {
  const dir = mkdtempSync(join(tmpdir(), "bps-release-"));
  try {
    // Without its own package.json, npm can install into a folder above this one.
    writeFileSync(join(dir, "package.json"), "{}");
    // One string, because Windows runs npm.cmd only through a shell.
    execSync(
      `npm install --save-dev --prefer-online ${PACKAGE}@${version} @biomejs/biome`,
      { cwd: dir, stdio: "inherit" },
    );
    writeFileSync(join(dir, "biome.json"), CONFIG);
    writeFileSync(join(dir, "bad.js"), BAD_SCRIPT);
    // Not through scripts/diagnostics.ts, which lints with this checkout and its Biome, not npm's.
    const biome = join(dir, "node_modules/@biomejs/biome/bin/biome");
    const { stderr, stdout } = spawnSync(
      process.execPath,
      [biome, "lint", "--reporter=rdjson", "bad.js"],
      { cwd: dir, encoding: "utf8" },
    );
    if (!stdout?.includes(EXPECTED)) {
      throw new Error(
        `${PACKAGE} ${version} installs, but does not report "${EXPECTED}". Biome printed:\n${stdout}${stderr}`,
      );
    }
  } finally {
    rmSync(dir, { force: true, recursive: true });
  }
}

async function main(): Promise<void> {
  const { version } = JSON.parse(
    readFileSync(new URL("../package.json", import.meta.url), "utf8"),
  ) as { version: string };
  try {
    await waitUntilServed(version);
    console.log(`npm serves ${PACKAGE} ${version} as latest.`);
    tryOut(version);
    console.log(`${PACKAGE} ${version} installs and reports "${EXPECTED}".`);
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
