// Tiny built packages for the tests of the comparisons (compare.test.ts, differences.test.ts).
import {
  mkdirSync,
  mkdtempSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after } from "node:test";

const temporary: string[] = [];
after(() => {
  for (const dir of temporary) rmSync(dir, { force: true, recursive: true });
});

/** A temporary folder with these files, removed when the tests end. */
export function folder(files: Record<string, string>): string {
  const dir = realpathSync.native(mkdtempSync(join(tmpdir(), "bps-test-")));
  temporary.push(dir);
  for (const [name, text] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, name)), { recursive: true });
    writeFileSync(join(dir, name), text);
  }
  return dir;
}

/** What a rule of a tiny package reports: this message on each call of `callee`. */
export type Reports = [callee: string, message: string, severity?: string];

/** A built package with these rules, and one preset, `strict`, holding those not opt-in. */
export function builtPackage(
  rules: Record<string, Reports>,
  optIn: string[] = [],
): string {
  const names = Object.keys(rules);
  const files: Record<string, string> = {
    "biome-manifest.json": JSON.stringify({
      configs: [{ strict: "./configs/strict.json" }],
      plugins: {
        presets: { strict: names.filter((name) => !optIn.includes(name)) },
        rules: names.map((name) => ({ [name]: `./dist/${name}.js` })),
      },
      version: 1,
    }),
    "configs/strict.json": JSON.stringify({
      linter: { rules: { preset: "none" } },
      plugins: ["biome-plugin-suitescript/presets/strict"],
    }),
    "package.json": JSON.stringify({
      exports: { biome: "./biome-manifest.json" },
      name: "biome-plugin-suitescript",
      version: "0.0.0",
    }),
  };
  for (const [name, [callee, message, severity = "warning"]] of Object.entries(
    rules,
  )) {
    files[`dist/${name}.js`] =
      `import { ast, defineRule, registerDiagnostic } from "@biomejs/runtime/plugin";
export const ${name} = defineRule({
  query: ast("JS_CALL_EXPRESSION"),
  run(node) {
    if (node.text.startsWith("${callee}(")) registerDiagnostic(node, "${severity}", ${JSON.stringify(message)});
  },
});
`;
  }
  return folder(files);
}
