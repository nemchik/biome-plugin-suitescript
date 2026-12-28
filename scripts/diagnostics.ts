// Runs Biome on test fixtures the way a consumer would and returns what it reports as
// data, or the text its fixes leave. The only module that knows Biome's output
// format: tests, `npm run docs` and `npm run compare` read diagnostics from here, never from
// Biome's text.
import { execFile } from "node:child_process";
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { availableParallelism, tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { requireBuild } from "./built.ts";
import { pool } from "./pool.ts";

const root = fileURLToPath(new URL("../", import.meta.url));
const biomeBin = join(root, "node_modules/@biomejs/biome/bin/biome");

/** Every fixture Biome lints: all but the one it must not (test/diagnostics.test.ts). */
export const FIXTURES = readdirSync(join(root, "test/fixtures"))
  .filter((name) => name !== "not-linted.txt")
  .sort();

/** Every verification probe, by the name `lint()` takes: `probes/<name>.js`. */
export const probes = () =>
  readdirSync(join(root, "verification/probes"))
    .filter((name) => name.endsWith(".js"))
    .sort()
    .map((name) => `probes/${name}`);

export type Severity = "error" | "warning" | "info";

/** One thing Biome reported. Positions are 1-based, as Biome prints them. */
export interface Diagnostic {
  /** The name of the fixture or probe, as passed in. */
  file: string;
  line: number;
  column: number;
  severity: Severity;
  /** `plugin` for this package's rules (Biome does not say which plugin), `lint/<group>/<rule>` for Biome's own. */
  category: string;
  message: string;
}

export interface LintOptions {
  /** Preset configs to extend, by name: `minimal`, `recommended`, `strict`. */
  extend?: string[];
  /** The preset of Biome's own rules the consumer's config sets over the extended one. */
  nativePreset?: "all" | "none" | "recommended";
  /** Report only plugin diagnostics (`--only=plugin`). Default true. */
  pluginsOnly?: boolean;
  /**
   * The folder of the built package to lint with. Default: this checkout. The fixtures
   * and Biome itself always come from this checkout. Only this checkout's build is
   * checked against its sources: a caller that names another folder has built or installed it.
   */
  packageRoot?: string;
}

/**
 * Every Biome run in this process takes a place here, so a caller can start as many
 * `lint()` calls as it likes (`Promise.all` keeps their results in order). `npm test`
 * runs every test file in one process (`--test-isolation=none`) so they share this too.
 */
const inTurn = pool(availableParallelism());

/**
 * Lints fixtures from test/fixtures, and probes ({@link probes}), with the built package
 * installed in node_modules.
 * `plugins` are plugin paths as a consumer's biome.json lists them. Returns every
 * diagnostic in the order {@link sortDiagnostics} gives, never Biome's own. Throws
 * when Biome does not run, writes no report or lints nothing, so a broken run never
 * reads as "nothing reported", and when this checkout's dist/ is missing, unfinished
 * or older than its sources (scripts/built.ts).
 */
export async function lint(
  plugins: string[],
  fixtures: string | readonly string[],
  {
    extend = [],
    nativePreset,
    packageRoot = root,
    pluginsOnly = true,
  }: LintOptions = {},
): Promise<Diagnostic[]> {
  const files = [
    ...new Set(typeof fixtures === "string" ? [fixtures] : fixtures),
  ];
  return inTurn(async () => {
    const dir = sharedProject(packageRoot, files);
    const config = writeConfig(dir, plugins, extend, nativePreset);
    // The probes as their folder: Windows refuses a command line over 32,767 characters.
    const paths = [...new Set(files.map((f) => (isProbe(f) ? dirname(f) : f)))];
    return parse(await run(dir, config, pluginsOnly, paths), files);
  });
}

/**
 * Lints a project given as text: its Biome config, as a consumer writes it (comments
 * allowed), and its files by path. Reports Biome's own rules too. Throws as {@link lint}
 * does, so also when Biome refuses the config, and when a rule fails and Biome says so
 * without a position, unless `failures` is given to take those messages.
 */
export async function lintProject(
  config: string,
  files: Record<string, string>,
  failures?: string[],
): Promise<Diagnostic[]> {
  return inTurn(async () => {
    const dir = consumerProject(root, []);
    const name = `biome-${configs++}.jsonc`;
    for (const [path, text] of Object.entries({ ...files, [name]: config })) {
      mkdirSync(dirname(join(dir, path)), { recursive: true });
      writeFileSync(join(dir, path), text);
    }
    const sources = Object.keys(files).filter((path) =>
      /\.([jt]s|vue|html)$/.test(path),
    );
    return parse(await run(dir, name, false, sources), sources, failures);
  });
}

/**
 * Applies the plugins' safe fixes to a copy of a fixture, as `biome lint --write` does
 * for a consumer, or with `unsafe` every fix, as `--write --unsafe` does, and returns
 * the text it leaves. Throws when Biome does not run or lints nothing.
 */
export async function applyFixes(
  plugins: string[],
  fixture: string,
  { unsafe = false } = {},
): Promise<string> {
  const flags = unsafe ? ["--write", "--unsafe"] : ["--write"];
  return inTurn(async () => {
    const dir = consumerProject(root, [fixture]);
    const config = writeConfig(dir, plugins);
    parse(await run(dir, config, true, [fixture], flags), [fixture]);
    return readFileSync(join(dir, fixture), "utf8");
  });
}

const projects = new Map<string, string>();

/**
 * One {@link consumerProject} per package and list of fixtures, kept for the process:
 * copying every fixture takes longer than linting it. Only for a run that writes nothing.
 */
function sharedProject(packageRoot: string, files: readonly string[]): string {
  const key = JSON.stringify([packageRoot, files]);
  let dir = projects.get(key);
  if (!dir) {
    dir = consumerProject(packageRoot, files);
    projects.set(key, dir);
  }
  return dir;
}

const isProbe = (file: string) => file.startsWith("probes/");

/** A folder with a built package installed as a consumer has it, and copies of the files. */
function consumerProject(
  packageRoot: string,
  files: readonly string[],
): string {
  if (packageRoot === root) requireBuild();
  // The folder is left behind: it holds junctions into this checkout, and removing
  // it is not worth the risk of a delete that follows one.
  const dir = mkdtempSync(join(tmpdir(), "bps-"));
  mkdirSync(join(dir, "node_modules/@biomejs"), { recursive: true });
  symlinkSync(
    packageRoot,
    join(dir, "node_modules/biome-plugin-suitescript"),
    "junction",
  );
  symlinkSync(
    join(root, "node_modules/@biomejs/runtime"),
    join(dir, "node_modules/@biomejs/runtime"),
    "junction",
  );
  for (const file of files) {
    const source = isProbe(file) ? "verification" : "test/fixtures";
    cpSync(join(root, source, file), join(dir, file));
  }
  return dir;
}

let configs = 0;

/**
 * Writes a run's Biome config into a consumer project and returns its name. Each run has
 * its own, passed with `--config-path`, because runs share a project.
 */
function writeConfig(
  dir: string,
  plugins: string[],
  extend: string[] = [],
  nativePreset?: LintOptions["nativePreset"],
): string {
  const config = `biome-${configs++}.json`;
  writeFileSync(
    join(dir, config),
    JSON.stringify({
      extends: extend.map((name) => `biome-plugin-suitescript/configs/${name}`),
      linter: {
        enabled: true,
        ...(nativePreset ? { rules: { preset: nativePreset } } : {}),
      },
      plugins,
    }),
  );
  return config;
}

/** What a Biome process left: its output, and its exit status (null when a signal ended it). */
interface Finished {
  stdout: string;
  stderr: string;
  status: number | null;
}

/** Runs Biome once. Rejects only when the process could not be run, not when Biome exits non-zero. */
export function spawnBiome(
  cwd: string,
  args: string[],
  bin = biomeBin,
): Promise<Finished> {
  return new Promise((resolve, reject) => {
    execFile(
      process.execPath,
      [bin, ...args],
      { cwd, encoding: "utf8", maxBuffer: Number.POSITIVE_INFINITY },
      (error, stdout, stderr) => {
        // A non-zero exit is an error whose code is the status; a failed spawn's code
        // is a name such as EAGAIN.
        const code = error ? error.code : 0;
        if (typeof code === "string") reject(error);
        else resolve({ status: code ?? null, stderr, stdout });
      },
    );
  });
}

async function run(
  dir: string,
  config: string,
  pluginsOnly: boolean,
  files: string[],
  flags: string[] = [],
): Promise<Finished> {
  const args = [
    "lint",
    // rdjson, not json: Biome marks its json reporter experimental, liable to
    // change in a patch release, and CI also tests against the latest Biome.
    "--reporter=rdjson",
    "--max-diagnostics=none",
    `--config-path=${config}`,
    ...(pluginsOnly ? ["--only=plugin"] : []),
    ...flags,
    ...files,
  ];
  // Under load the spawn itself can fail. Retry once, then fail clearly.
  try {
    return await spawnBiome(dir, args).catch(() => spawnBiome(dir, args));
  } catch (error) {
    throw new Error(
      `Biome did not run on ${files.join(", ")}: ${(error as Error).message}`,
      { cause: error },
    );
  }
}

/** Biome's rdjson report (reviewdog's Diagnostic Format), as far as it is read here. */
interface Rdjson {
  diagnostics?: {
    code?: { value?: string };
    location?: {
      path?: string;
      range?: { start?: { line?: number; column?: number } };
    };
    message?: string;
    severity?: string;
  }[];
}

const SEVERITIES: Record<string, Severity> = {
  ERROR: "error",
  INFO: "info",
  WARNING: "warning",
};

/**
 * Reads the rdjson report of one Biome run on these files. Throws when Biome wrote none or
 * linted nothing.
 */
export function parse(
  r: Finished,
  files: string[],
  failures?: string[],
): Diagnostic[] {
  let report: Rdjson;
  try {
    report = JSON.parse(r.stdout) as Rdjson;
  } catch {
    throw new Error(
      `Biome wrote no report for ${files.join(", ")} (exit status ${r.status}):\n${r.stdout}${r.stderr}`,
    );
  }
  const diagnostics = report.diagnostics ?? [];
  // Biome exits non-zero for an error it reports, and also when it lints nothing (every
  // path ignored or of a kind it does not lint): then the report is valid and empty.
  if (
    /No files were processed/.test(r.stderr) ||
    (r.status !== 0 && diagnostics.length === 0)
  ) {
    throw new Error(
      `Biome linted nothing in ${files.join(", ")} (exit status ${r.status}):\n${r.stderr}`,
    );
  }
  const found = diagnostics.flatMap((d) => {
    const severity = SEVERITIES[d.severity ?? ""];
    const start = d.location?.range?.start;
    if (failures && !d.location && / errored: /.test(d.message ?? "")) {
      failures.push(d.message ?? "");
      return [];
    }
    if (!severity || !d.location?.path || !start?.line || !start.column) {
      throw new Error(
        `Biome reported a diagnostic this module cannot read: ${JSON.stringify(d)}`,
      );
    }
    return {
      category: d.code?.value ?? "",
      column: start.column,
      file: d.location.path.replace(/\\/g, "/"),
      line: start.line,
      message: d.message ?? "",
      severity,
    };
  });
  return sortDiagnostics(found, files);
}

/**
 * Sorts diagnostics by fixture in the order given, then by line, column, category and
 * message. Biome's own order within one file is not stable from run to run, and the
 * rule pages' examples and the tests must not depend on it.
 */
export function sortDiagnostics(
  diagnostics: readonly Diagnostic[],
  files: readonly string[],
): Diagnostic[] {
  // By code unit, not localeCompare: the order must not depend on the machine's locale.
  const text = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
  return diagnostics.toSorted(
    (a, b) =>
      files.indexOf(a.file) - files.indexOf(b.file) ||
      a.line - b.line ||
      a.column - b.column ||
      text(a.category, b.category) ||
      text(a.message, b.message),
  );
}
