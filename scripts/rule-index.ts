// The index of the rule pages, docs/rules/README.md: one short row per rule, unpadded, from the
// rules' data, the manifest, scripts/native-rules.ts and each rule's severity from a real run
// (scripts/rule-runs.ts). `npm run docs` writes it with the pages (scripts/rule-docs.ts).
import { NATIVE_RULES } from "./native-rules.ts";
import { severityOf } from "./rule-runs.ts";
import { BIOME, NATIVE_INFO, RULES } from "./rule-sources.ts";
import { PRESET_NAMES } from "./sources.ts";

const NOTICE = `<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change a row, edit the rule's data at the end of src/rules/<name>.ts, or in
  scripts/rules/<name>.ts for a rule that still has that file (NATIVE_INFO in
  scripts/rule-sources.ts for a Biome rule). To change the text, edit scripts/rule-index.ts.
  Then run \`npm run build\` and \`npm run docs\` and commit the result.
-->`;

const row = (cells: string[]) => `| ${cells.join(" | ")} |`;

const table = (rows: string[][]) =>
  [["Rule", "Severity", "Preset", "Description"], Array(4).fill("---"), ...rows]
    .map(row)
    .join("\n");

/** The index as markdown. `presets` is the manifest's rule list per preset. */
export async function renderIndex(
  presets: Record<string, string[]>,
): Promise<string> {
  const names = Object.keys(RULES).sort();
  // One Biome run per rule, started together so they overlap.
  const severities = await Promise.all(names.map(severityOf));
  const own = names.map((name, i) => [
    `[\`${name}\`](${name}.md)`,
    severities[i] as string,
    PRESET_NAMES.find((p) => presets[p]?.includes(name)) ?? "opt-in",
    RULES[name]?.description ?? "",
  ]);
  const native = NATIVE_RULES.map((rule) => {
    const info = NATIVE_INFO[rule.name];
    if (!info) throw new Error(`${rule.name} is missing from NATIVE_INFO`);
    return [
      `[\`${rule.name}\`](${BIOME}${info.slug}/)`,
      rule.severity,
      PRESET_NAMES.find((p) => rule.presets.some((r) => r === p)) ?? "",
      info.description,
    ];
  }).sort(([a = ""], [b = ""]) => (a < b ? -1 : 1));
  return [
    NOTICE,
    "",
    "# Rules",
    "",
    "Every rule in this plugin, by name. A rule's page has an example, the details and the sources it comes from.",
    "",
    `- **Severity:** \`error\` when the code breaks, \`warn\` when it works but should not be done ([ADR 0013](../adr/0013-rule-severity-means-it-breaks-or-it-should-not-be-done.md)).`,
    "- **Preset:** the smallest preset that has the rule. `recommended` includes `minimal`, and `strict` includes `recommended`. An `opt-in` rule is in no preset, and its page says why: add it to `plugins` by name.",
    "",
    table(own),
    "",
    "## Native Biome rules",
    "",
    "Biome's own rules that our configs turn on because an Oracle source asks for them or because they replace a rule of ours. `configs/recommended` and `configs/strict` also turn on every other rule Biome recommends. The severity `on` means Biome's own default for the rule. See [how the rules work](../how-rules-work.md#native-biome-rules).",
    "",
    table(native),
    "",
  ].join("\n");
}
