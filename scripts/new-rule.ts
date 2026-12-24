// Starts a new rule: `npm run new-rule -- noFoo --tier 3 [--grit]`.
// Creates the rule file, a fixture and the rule's data file (scripts/rules/<name>.ts: its
// sources, preset and test cases), each marked `TODO(new-rule)`, and edits no existing file
// (#251). The marker is a decision for a human (source, severity, preset), and
// `test/new-rule.test.ts` fails while any marker is left. docs/rule-priority.md has the policy.
import { existsSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseArgs } from "node:util";

export const MARKER = "TODO(new-rule)";

export interface Options {
  name: string;
  tier: number;
  grit?: boolean;
  /** Repository root; defaults to this repository. */
  root?: string;
}

export interface Result {
  created: string[];
}

const NAME = /^[a-z][a-z0-9]*(?:[A-Z][a-z0-9]*)+$/;

/** Where the severity and preset policy is stated. The scaffold points there instead of repeating it. */
const POLICY = 'docs/rule-priority.md, "Severity and presets"';

function guidance(name: string): string[] {
  return [
    `${MARKER}: quote the source verbatim and say which file or page it came from. Its tier is already in scripts/rules/${name}.ts: confirm it there. This comment need not repeat it (docs/rule-priority.md, "Recording the source").`,
    `${MARKER}: severity and preset. Choose both from ${POLICY}, and say here why.`,
    `${MARKER}: verification. For each claim about what the platform does, cite its results page (docs/verification/results/<slug>.md) or mark it unverified, and cite the contradiction (C-001 style id in docs/verification/contradictions.md) when sources disagree. Ask the maintainer to run the test if you cannot (docs/rule-priority.md, "Verified facts").`,
  ];
}

function typescriptRule(name: string): string {
  return `import { ast, registerDiagnostic } from "@biomejs/runtime/plugin";
import { defineRule } from "../lib/file.ts";

${guidance(name)
  .map((line) => `// ${line}`)
  .join("\n")}
export const ${name} = defineRule({
  query: ast("JS_CALL_EXPRESSION"),
  run(node) {
    // ${MARKER}: decide what to report. This placeholder condition never matches.
    if (node.text === "${MARKER}") {
      registerDiagnostic(node, "warning", "${MARKER}: say what is wrong and what to do instead.");
    }
  },
});
`;
}

function gritRule(name: string): string {
  return `engine biome(1.0)
language js(typescript, jsx)

${guidance(name)
  .map((line) => `// ${line}`)
  .join("\n")}
\`TODO_new_rule_pattern($args)\` where {
  register_diagnostic(span=$args, message="${MARKER}: say what is wrong and what to do instead.", severity="warn")
}
`;
}

function fixture(name: string): string {
  return `// ${MARKER}: write the SuiteScript that ${name} should report (and, below it, code it must leave alone),
// then set the expected count for it in scripts/rules/${name}.ts.
`;
}

function data(name: string, tier: number): string {
  return `import type { RuleData } from "../sources.ts";

export default {
  // ${MARKER}: make test/fixtures/${name}.js report ${name} and set the expected count.
  cases: [["${name}.js", 1]],
  description: "${MARKER}: describe the rule in one line (150 characters at most; anything more goes in an optional \`details\`)",
  // Set the smallest preset the rule is in (${POLICY}), or
  // keep \`optIn\` with the reason it is in no preset.
  preset: { optIn: "${MARKER}: choose the preset" },
  sources: [
    {
      label: "${MARKER}: name the source",
      tier: ${tier},
      url: "https://example.invalid/${MARKER}",
    },
  ],
} satisfies RuleData;
`;
}

/** A path with forward slashes, as messages show it on every platform. */
const shown = (path: string) => path.replace(/\\/g, "/");

export function scaffold(options: Options): Result {
  const { name, tier, grit = false } = options;
  const root = options.root ?? fileURLToPath(new URL("../", import.meta.url));
  if (!NAME.test(name)) {
    throw new Error(
      `"${name}" is not a camelCase rule name of two or more words (for example noLookupInLoop).`,
    );
  }
  if (!Number.isInteger(tier) || tier < 1 || tier > 5) {
    throw new Error(
      "--tier must be 1 to 5: 1 Oracle agent skills, 2 type definitions, 3 Oracle documentation, 4 SuiteScript-specific, 5 generic JavaScript (docs/rule-priority.md).",
    );
  }

  const rulePath = join("src", "rules", `${name}.${grit ? "grit" : "ts"}`);
  const fixturePath = join("test", "fixtures", `${name}.js`);
  const dataPath = join("scripts", "rules", `${name}.ts`);
  const at = (path: string) => join(root, path);

  for (const other of [`${name}.ts`, `${name}.grit`]) {
    if (existsSync(join(root, "src", "rules", other))) {
      throw new Error(`src/rules/${other} already exists.`);
    }
  }
  for (const path of [fixturePath, dataPath]) {
    if (existsSync(at(path))) throw new Error(`${shown(path)} already exists.`);
  }

  writeFileSync(at(rulePath), grit ? gritRule(name) : typescriptRule(name));
  writeFileSync(at(fixturePath), fixture(name));
  writeFileSync(at(dataPath), data(name, tier));

  return { created: [rulePath, fixturePath, dataPath] };
}

function main(): void {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: { grit: { type: "boolean" }, tier: { type: "string" } },
  });
  const name = positionals[0];
  if (!name || positionals.length > 1 || values.tier === undefined) {
    console.error(
      "Usage: npm run new-rule -- <ruleName> --tier <1-5> [--grit]",
    );
    process.exit(2);
  }
  let result: Result;
  try {
    result = scaffold({
      grit: values.grit ?? false,
      name,
      tier: Number(values.tier),
    });
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(2);
  }
  const lines = [
    ...result.created.map((file) => `created ${shown(file)}`),
    "",
    `Every ${MARKER} is a decision for you, and npm test fails until none is left:`,
    `1. Choose the severity and preset from docs/rule-priority.md, and confirm the tier, which is already in scripts/rules/${name}.ts. Set the preset there (or keep \`optIn\` with a reason).`,
    `2. Quote the source and give the reason for the severity in the rule's comment, and fill in its description and sources in scripts/rules/${name}.ts. Verify any claim about what the platform does, or mark it unverified (docs/verification/README.md).`,
    `3. Write the rule, make its fixture report it, and set the expected count in scripts/rules/${name}.ts.`,
    "4. Run: npm run build, npm run docs, npm run format, npm test.",
  ];
  console.log(lines.join("\n"));
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  main();
}
