// Copies the GritQL rules into dist/, bundles each preset's rules, and writes
// biome-manifest.json and the preset configs from the rule files in src/rules. Run after
// `tsc` (see the `build` script).
import { copyFileSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { formatWithBiome } from "./biome.ts";
import { bundle } from "./bundle.ts";
import { NATIVE_RULES } from "./native-rules.ts";
import { PRESETS } from "./rule-sources.ts";

const root = new URL("../", import.meta.url);
const sourceRules = new URL("src/rules/", root);
const distRules = new URL("dist/rules/", root);

mkdirSync(distRules, { recursive: true });

const rules: Record<string, string>[] = [];
const gritRules = new Set<string>();
for (const file of readdirSync(sourceRules).sort()) {
  const [name, extension] = file.split(".");
  if (!name) continue;
  if (extension === "grit") {
    copyFileSync(new URL(file, sourceRules), new URL(file, distRules));
    rules.push({ [name]: `./dist/rules/${file}` });
    gritRules.add(name);
  } else if (extension === "ts") {
    rules.push({ [name]: `./dist/rules/${name}.js` });
  }
}

// Each rule's data file (scripts/rules/<name>.ts) names the smallest preset it is in, and the
// presets nest: `minimal` is in `recommended`, which is in `strict`. docs/rule-priority.md
// ("Severity and presets") says which preset a rule belongs in.

const manifest = {
  $schema: "./node_modules/@biomejs/biome/manifest_schema.json",
  configs: [
    { suitescript2: "./configs/suitescript2.json" },
    { minimal: "./configs/minimal.json" },
    { recommended: "./configs/recommended.json" },
    { strict: "./configs/strict.json" },
  ],
  plugins: { presets: PRESETS, rules },
  version: 1,
};

const manifestPath = fileURLToPath(new URL("biome-manifest.json", root));
writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
formatWithBiome(manifestPath);

// One config per preset: its rules in one bundled file (ADR 0020), a GritQL rule, which no
// JavaScript bundle can hold, by name, plus the native rules and SuiteScript globals, so a
// consumer extends a single entry. `recommended` and `strict` start from every
// rule Biome recommends and turn none off (ADR 0018). `configs/minimal` turns Biome's own
// rules off: `minimal` reports only files NetSuite cannot run, and Biome's recommended
// rules (`noDoubleEquals`, ...) would report working legacy code (ADR 0016). A consumer's
// own `preset` still wins.
mkdirSync(new URL("configs/", root), { recursive: true });
for (const name of Object.keys(PRESETS) as (keyof typeof PRESETS)[]) {
  const linter: Record<string, Record<string, unknown> | string> = {
    preset: name === "minimal" ? "none" : "recommended",
  };
  for (const rule of NATIVE_RULES) {
    if (!(rule.presets as readonly string[]).includes(name)) continue;
    let group = linter[rule.group] as Record<string, unknown> | undefined;
    if (!group) {
      group = {};
      linter[rule.group] = group;
    }
    group[rule.name] = rule.severity;
  }
  const grit = PRESETS[name].filter((rule) => gritRules.has(rule));
  const js = PRESETS[name].filter((rule) => !gritRules.has(rule));
  const config = {
    javascript: { globals: ["define", "require", "log", "util"] },
    linter: { rules: linter },
    plugins: [
      { path: `../dist/bundles/${name}.js`, resolutionKind: "config" },
      ...grit.map((rule) => `biome-plugin-suitescript/${rule}`),
    ],
  };
  const path = fileURLToPath(new URL(`configs/${name}.json`, root));
  writeFileSync(path, `${JSON.stringify(config, null, 2)}\n`);
  formatWithBiome(path);
  // Last: scripts/built.ts takes a preset's bundle as the sign that its build finished.
  await bundle(name, js);
}

console.log(`Manifest: ${rules.length} rules`);
