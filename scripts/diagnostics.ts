// Runs Biome on test fixtures the way a consumer would and returns what it reports as
// data, or the text its safe fixes leave. The only module that knows Biome's output
// format: tests, `npm run docs` and `npm run readme` read diagnostics from here, never
// from Biome's text.
import { spawnSync } from "node:child_process";
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const biomeBin = join(root, "node_modules/@biomejs/biome/bin/biome");

export type Severity = "error" | "warning" | "info";

/** One thing Biome reported. Positions are 1-based, as Biome prints them. */
export interface Diagnostic {
  /** The fixture's name, as passed in. */
  file: string;
  line: number;
  column: number;
  severity: Severity;
  /** `plugin` for this package's rules (Biome does not say which plugin), `lint/<group>/<rule>` for Biome's own. */
  category: string;
  message: string;
}

export interface LintOptions {
  /** Preset configs to extend, by name: `minimal`, `recommended`, `all`. */
  extend?: string[];
  /** Report only plugin diagnostics (`--only=plugin`). Default true. */
  pluginsOnly?: boolean;
}

/**
 * Lints fixtures from test/fixtures with the built package installed in node_modules.
 * `plugins` are plugin paths as a consumer's biome.json lists them. Returns every
 * diagnostic in the order {@link sortDiagnostics} gives, never Biome's own. Throws
 * when Biome does not run, writes no report or lints nothing, so a broken run never
 * reads as "nothing reported".
 */
export function lint(
  plugins: string[],
  fixtures: string | readonly string[],
  { extend = [], pluginsOnly = true }: LintOptions = {},
): Diagnostic[] {
  const files = [
    ...new Set(typeof fixtures === "string" ? [fixtures] : fixtures),
  ];
  const dir = consumerProject(plugins, files, extend);
  return parse(run(dir, pluginsOnly, files), files);
}

/**
 * Applies the plugins' safe fixes to a copy of a fixture, as `biome lint --write` does
 * for a consumer, and returns the text it leaves. Throws when Biome does not run or
 * lints nothing.
 */
export function applySafeFixes(plugins: string[], fixture: string): string {
  const dir = consumerProject(plugins, [fixture]);
  parse(run(dir, true, [fixture], ["--write"]), [fixture]);
  return readFileSync(join(dir, fixture), "utf8");
}

/** A folder that uses the built package as a consumer does, with copies of the fixtures. */
function consumerProject(
  plugins: string[],
  files: readonly string[],
  extend: string[] = [],
): string {
  // The folder is left behind: it holds junctions into this checkout, and removing
  // it is not worth the risk of a delete that follows one.
  const dir = mkdtempSync(join(tmpdir(), "bps-"));
  mkdirSync(join(dir, "node_modules/@biomejs"), { recursive: true });
  symlinkSync(
    root,
    join(dir, "node_modules/biome-plugin-suitescript"),
    "junction",
  );
  symlinkSync(
    join(root, "node_modules/@biomejs/runtime"),
    join(dir, "node_modules/@biomejs/runtime"),
    "junction",
  );
  writeFileSync(
    join(dir, "biome.json"),
    JSON.stringify({
      extends: extend.map((name) => `biome-plugin-suitescript/configs/${name}`),
      linter: { enabled: true },
      plugins,
    }),
  );
  for (const file of files) {
    cpSync(join(root, "test/fixtures", file), join(dir, file));
  }
  return dir;
}

function run(
  dir: string,
  pluginsOnly: boolean,
  files: string[],
  flags: string[] = [],
) {
  const spawn = () =>
    spawnSync(
      process.execPath,
      [
        biomeBin,
        "lint",
        // rdjson, not json: Biome marks its json reporter experimental, liable to
        // change in a patch release, and CI also tests against the latest Biome.
        "--reporter=rdjson",
        "--max-diagnostics=none",
        ...(pluginsOnly ? ["--only=plugin"] : []),
        ...flags,
        ...files,
      ],
      { cwd: dir, encoding: "utf8" },
    );
  // Under load the spawn itself can fail, leaving stdout and stderr null. Retry once,
  // then fail clearly.
  let r = spawn();
  if (r.error || r.stdout == null) r = spawn();
  if (r.error || r.stdout == null) {
    throw new Error(
      `Biome did not run on ${files.join(", ")}: ${r.error?.message ?? `exit status ${r.status}, signal ${r.signal}`}`,
    );
  }
  return r;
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

function parse(
  r: { stdout: string; stderr: string | null; status: number | null },
  files: string[],
): Diagnostic[] {
  let report: Rdjson;
  try {
    report = JSON.parse(r.stdout) as Rdjson;
  } catch {
    throw new Error(
      `Biome wrote no report for ${files.join(", ")} (exit status ${r.status}):\n${r.stdout}${r.stderr ?? ""}`,
    );
  }
  const diagnostics = report.diagnostics ?? [];
  // Biome exits non-zero for an error it reports, and also when it lints nothing (every
  // path ignored or of a kind it does not lint): then the report is valid and empty.
  if (
    /No files were processed/.test(r.stderr ?? "") ||
    (r.status !== 0 && diagnostics.length === 0)
  ) {
    throw new Error(
      `Biome linted nothing in ${files.join(", ")} (exit status ${r.status}):\n${r.stderr ?? ""}`,
    );
  }
  const found = diagnostics.map((d) => {
    const severity = SEVERITIES[d.severity ?? ""];
    const start = d.location?.range?.start;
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
