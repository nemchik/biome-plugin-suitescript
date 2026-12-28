// Writes one page per plugin rule and their index (scripts/rule-index.ts) to docs/rules/ from the
// rules' data, the manifest and a real run of the rule on its case fixtures. Run
// `npm run build` first, then `npm run docs`.
import {
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { fileURLToPath } from "node:url";
import { requireBuild } from "./built.ts";
import { renderIndex } from "./rule-index.ts";
import { caseDiagnostics, severityOf } from "./rule-runs.ts";
import {
  ADR,
  EXAMPLES,
  RULES,
  type RuleInfo,
  type Source,
  TIER_ZERO,
  UNCONFIRMED,
  VERIFICATION,
  VERIFICATIONS,
} from "./rule-sources.ts";
import { PRESET_NAMES } from "./sources.ts";

const root = new URL("../", import.meta.url);

const NOTICE = `<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run \`npm run build\`
  and \`npm run docs\` and commit the result. See docs/rule-priority.md.
-->`;

/** The ADR with one section per preference rule (docs/rule-priority.md, "Rule names"). */
const PREFERENCES = `${ADR}0019-preference-rules-say-why-they-exist.md`;

const link = (source: Source) =>
  `[${source.label}](${source.url})${source.note ? ` (${source.note})` : ""}`;

/** The rule's first diagnostic by position on its example fixture, as the flagged line and message. */
async function example(name: string): Promise<string> {
  const fixture = EXAMPLES[name];
  if (!fixture)
    throw new Error(
      `${name} has no example: give its data a case that reports it, or an \`example\``,
    );
  const first = (await caseDiagnostics(name)).find((d) => d.file === fixture);
  if (!first) throw new Error(`${name} reports nothing on ${fixture}`);
  const { line } = first;
  const source = readFileSync(new URL(`test/fixtures/${fixture}`, root), "utf8")
    .split(/\r?\n/)
    [line - 1]?.replace(/\t/g, "  ")
    .trim();
  const lang = fixture.endsWith(".ts") ? "ts" : "js";
  const level = first.severity;
  return [
    `\`\`\`${lang}`,
    source ?? "",
    "```",
    "",
    `Reported as ${level}: ${first.message} (\`${fixture}\`, line ${line}).`,
  ].join("\n");
}

async function page(
  name: string,
  info: RuleInfo,
  presets: readonly string[],
): Promise<string> {
  const severity = await severityOf(name);
  const decisions = TIER_ZERO[name] ?? [];
  const sources = [
    ...decisions.map((a) => `- Tier 0: [ADR ${a.slice(0, 4)}](${ADR}${a}.md)`),
    ...info.sources.map((s) => `- Tier ${s.tier}: ${link(s)}`),
    ...(VERIFICATIONS[name] ?? []).map(
      (v) => `- Verified: [${v}](${VERIFICATION}${v}.md)`,
    ),
    ...(UNCONFIRMED[name] ?? []).map(
      (v) => `- Tested, not confirmed: [${v}](${VERIFICATION}${v}.md)`,
    ),
  ];
  const orPreset = presets.length > 0 ? " or through a preset" : "";
  const where = presets.length > 0 ? presets.join(", ") : "none (opt-in)";
  return [
    NOTICE,
    "",
    `# \`${name}\``,
    "",
    `${info.description}.`,
    "",
    `- **Severity:** ${severity}`,
    `- **Presets:** ${where}`,
    ...(info.optIn ? [`- **Opt-in:** ${info.optIn}`] : []),
    ...(name.startsWith("prefer")
      ? [
          `- **Preference rule:** [why it exists and when to leave it off](${PREFERENCES}#${name.toLowerCase()})`,
        ]
      : []),
    "",
    "## Example",
    "",
    "Flagged when this rule alone is enabled:",
    "",
    await example(name),
    "",
    ...(info.details ? ["## Details", "", info.details, ""] : []),
    "## Rule source",
    "",
    ...sources,
    "",
    `Enable it with \`"plugins": ["biome-plugin-suitescript/${name}"]\`${orPreset}. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).`,
    "",
  ].join("\n");
}

/** Every page and their index (`README.md`) as `file name -> content`. */
export async function pages(): Promise<Record<string, string>> {
  const manifest = JSON.parse(
    readFileSync(new URL("biome-manifest.json", root), "utf8"),
  ) as { plugins: { presets: Record<string, string[]> } };
  const entries = await Promise.all(
    Object.entries(RULES).map(async ([name, info]) => {
      const presets = PRESET_NAMES.filter((p) =>
        manifest.plugins.presets[p]?.includes(name),
      );
      return [`${name}.md`, await page(name, info, presets)] as const;
    }),
  );
  return {
    ...Object.fromEntries(entries),
    "README.md": await renderIndex(manifest.plugins.presets),
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  // Before the pages are deleted: a stale build must leave them as they are.
  requireBuild();
  const dir = new URL("docs/rules/", root);
  rmSync(dir, { force: true, recursive: true });
  mkdirSync(dir, { recursive: true });
  const all = await pages();
  for (const [file, content] of Object.entries(all)) {
    writeFileSync(new URL(file, dir), content);
  }
  console.log(
    `${readdirSync(dir).length - 1} rule pages and their index written`,
  );
}
