// Installs a packed archive of this package with npm and with pnpm, each in an empty folder, and
// lints with it as a consumer would: every config and preset, one rule by name, the rules in no
// preset, one ignore comment. CI runs it on every pull request, and the Release workflow on the
// archive it then publishes, so a file missing from the package fails before anyone can install it:
//   npm pack
//   node scripts/try-package.ts biome-plugin-suitescript-<version>.tgz
import { execSync } from "node:child_process";
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parse, spawnBiome } from "./diagnostics.ts";

export const PACKAGE = "biome-plugin-suitescript";
/** In every preset, so every preset reports {@link BAD_SCRIPT}. */
const RULE = "noUnknownModuleDependency";

export const BAD_SCRIPT = `/**
 * @NApiVersion 2.1
 */
define([
  "N/nope",
  "N/gone",
], (nope, gone) => ({ run: () => nope.run(gone) }));
`;
const IGNORED_SCRIPT = BAD_SCRIPT.replace(
  '  "N/nope"',
  `  // biome-ignore lint/plugin/${PACKAGE}/${RULE}: try-package\n  "N/nope"`,
);
/** What each preset reports on {@link BAD_SCRIPT}, among other findings. */
export const EXPECTED = ["N/nope", "N/gone"].map(
  (name) => `NetSuite has no module '${name}'`,
);

/** The part of biome-manifest.json that names what a consumer can extend or list. */
interface Manifest {
  configs: Record<string, string>[];
  plugins: {
    presets: Record<string, string[]>;
    rules: Record<string, string>[];
  };
}

/**
 * Runs the install command in an empty folder, then throws unless the installed package works,
 * naming everything that does not. The command must install this package and `@biomejs/biome`.
 */
export async function tryOut(install: string): Promise<void> {
  const dir = mkdtempSync(join(tmpdir(), "bps-try-"));
  try {
    // Without its own package.json, npm can install into a folder above this one.
    writeFileSync(join(dir, "package.json"), "{}");
    execSync(install, { cwd: dir, stdio: "inherit" });

    const read = (path: string): unknown =>
      JSON.parse(
        readFileSync(join(dir, "node_modules", PACKAGE, path), "utf8"),
      );
    // Through `exports`, because Biome 2.6.12 finds biome-manifest.json even when that is wrong.
    const { exports } = read("package.json") as { exports: { biome: string } };
    // From the installed package, so a new config or preset is covered.
    const manifest = read(exports.biome) as Manifest;
    const presets = Object.keys(manifest.plugins.presets);
    const inPresets = new Set(Object.values(manifest.plugins.presets).flat());
    // By name only, so no preset would notice that one of their files is missing.
    const optIn = manifest.plugins.rules
      .flatMap(Object.keys)
      .filter((name) => !inPresets.has(name));
    const byName = { plugins: [`${PACKAGE}/${RULE}`] };
    const checks: Check[] = [
      ...manifest.configs.flatMap(Object.keys).map((name) => ({
        config: { extends: [`${PACKAGE}/configs/${name}`] },
        // A config without a preset, such as suitescript2, has no rules: it only has to load.
        expected: presets.includes(name) ? EXPECTED : [],
        what: `configs/${name}`,
      })),
      ...presets.map((name) => ({
        config: { plugins: [`${PACKAGE}/presets/${name}`] },
        expected: EXPECTED,
        what: `presets/${name}`,
      })),
      { config: byName, expected: EXPECTED, what: `${RULE} by name` },
      {
        config: {
          plugins: [RULE, ...optIn].map((name) => `${PACKAGE}/${name}`),
        },
        expected: EXPECTED,
        what: `the ${optIn.length} rules in no preset, by name`,
      },
      {
        config: byName,
        expected: EXPECTED.slice(1),
        script: IGNORED_SCRIPT,
        what: "an ignore comment for the first of two findings",
      },
    ];
    // At the same time: a preset that loads each rule's own file takes many seconds.
    const failures = await Promise.all(
      checks.map((check, index) => whyItFails(check, dir, index)),
    );
    const failed = failures.filter((failure) => failure !== undefined);
    if (failed.length > 0) throw new Error(failed.join("\n"));
    console.log(`All work: ${checks.map(({ what }) => what).join(", ")}.`);
  } finally {
    rmSync(dir, { force: true, recursive: true });
  }
}

/** One Biome run in the folder, and which of the {@link EXPECTED} findings it must report. */
interface Check {
  what: string;
  config: object;
  expected: string[];
  /** Default: {@link BAD_SCRIPT}. */
  script?: string;
}

/** Runs a check with the folder's own Biome. `index` keeps its files apart from the others'. */
async function whyItFails(
  { config, expected, script = BAD_SCRIPT, what }: Check,
  dir: string,
  index: number,
): Promise<string | undefined> {
  const configFile = `biome-${index}.json`;
  const file = `bad-${index}.js`;
  writeFileSync(join(dir, configFile), JSON.stringify(config));
  writeFileSync(join(dir, file), script);
  try {
    const found = parse(
      await spawnBiome(
        dir,
        ["lint", "--reporter=rdjson", `--config-path=${configFile}`, file],
        join(dir, "node_modules/@biomejs/biome/bin/biome"),
      ),
      [file],
    );
    const reported = EXPECTED.filter((text) =>
      found.some(({ message }) => message.includes(text)),
    );
    if (reported.join() === expected.join()) return undefined;
    return `${what}: expected ${JSON.stringify(expected)}, but got ${JSON.stringify(reported)}.`;
  } catch (error) {
    return `${what}: ${(error as Error).message}`;
  }
}

async function main(): Promise<void> {
  const archive = resolve(process.argv[2] ?? "");
  if (!archive.endsWith(".tgz") || !existsSync(archive)) {
    throw new Error("Give the archive that `npm pack` wrote.");
  }
  const { devDependencies } = JSON.parse(
    readFileSync(new URL("../package.json", import.meta.url), "utf8"),
  ) as { devDependencies: Record<string, string> };
  // The locked Biome, so that a new Biome release cannot fail a pull request.
  const packages = `"${archive}" @biomejs/biome@${devDependencies["@biomejs/biome"]}`;
  // By its file, which works without pnpm's install scripts.
  const pnpm = fileURLToPath(
    new URL("../node_modules/pnpm/bin/pnpm.mjs", import.meta.url),
  );
  // Strings, because Windows runs npm.cmd only through a shell.
  const installs = {
    npm: `npm install --save-dev ${packages}`,
    pnpm: `"${process.execPath}" "${pnpm}" add --save-dev ${packages}`,
  };
  for (const [manager, install] of Object.entries(installs)) {
    console.log(`Installing with ${manager}`);
    try {
      await tryOut(install);
    } catch (error) {
      console.error(
        `The packed package fails when ${manager} installs it.\n${(error as Error).message}`,
      );
      process.exitCode = 1;
    }
  }
}

if (import.meta.main) await main();
