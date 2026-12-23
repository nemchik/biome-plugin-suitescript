// The Biome configs the README and the guides show, run as a consumer would copy them.
// Biome refuses to start on a config that names a rule it cannot find, so a rule that is
// renamed, or that leaves nursery, fails here.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { describe, test } from "node:test";
import { lintProject } from "../scripts/diagnostics.ts";

const read = (file: string) =>
  readFileSync(new URL(`../${file}`, import.meta.url), "utf8").replace(
    /\r\n/g,
    "\n",
  );

/** Every `json` or `jsonc` block, with the line it starts on. */
const samples = [
  "README.md",
  ...readdirSync(new URL("../docs/", import.meta.url))
    .filter((name) => name.endsWith(".md"))
    .map((name) => `docs/${name}`),
].flatMap((file) => {
  const text = read(file);
  return [...text.matchAll(/^( *)```jsonc?\n([\s\S]*?)^\1```$/gm)].map(
    (match) => ({
      at: `${file}:${text.slice(0, match.index).split("\n").length}`,
      config: match[2] ?? "",
      file,
    }),
  );
});

/** The one sample in the adoption guide that matches. */
function sample(pattern: RegExp): string {
  const found = samples.filter(
    ({ config, file }) =>
      file === "docs/adopting-in-an-existing-project.md" &&
      pattern.test(config),
  );
  assert.equal(found.length, 1, `samples that match ${pattern}`);
  return found[0]?.config ?? "";
}

const SCRIPTS = "src/FileCabinet/SuiteScripts";
const MAIN = '{ "extends": ["biome-plugin-suitescript/configs/recommended"] }';

/** [file, rule] of the reports from one of Biome's own rules. */
const reports = async (
  rule: string,
  config: string,
  files: Record<string, string>,
) =>
  (await lintProject(config, files))
    .filter((d) => d.category.endsWith(`/${rule}`))
    .map((d) => d.file);

// Every test at once: lintProject() bounds how many Biome processes run.
describe("concurrent", { concurrency: true }, () => {
  test("the samples were found", () => {
    for (const file of ["README.md", "docs/adopting-in-an-existing-project.md"])
      assert.ok(samples.some((s) => s.file === file));
  });

  for (const { at, config } of samples) {
    test(`Biome accepts the config at ${at}`, async () => {
      await lintProject(config, {
        // A review config extends the project's own.
        "biome.json": MAIN,
        [`${SCRIPTS}/lib/helper.js`]: "define([], () => ({}));\n",
        "src/TypeScripts/helper.ts": "export const helper = 1;\n",
      });
    });
  }

  test("a config that names a missing rule is refused", async () => {
    await assert.rejects(
      lintProject('{ "plugins": ["biome-plugin-suitescript/entryPoints"] }', {
        "a.js": "",
      }),
      /does not export rule entryPoints/,
    );
  });

  test("the noConsole sample reports console outside the client folder, and an ignore comment accepts it", async () => {
    const code = 'define([], () => {\n\tconsole.log("x");\n});\n';
    const client = `${SCRIPTS}/client/a.js`;
    const library = `${SCRIPTS}/lib/a.js`;
    const mixed = `${SCRIPTS}/mixed/a.js`;
    const comment = /^\/\/ biome-ignore-all lint\/suspicious\/noConsole.*$/m;
    const ignore = comment.exec(
      read("docs/adopting-in-an-existing-project.md"),
    )?.[0];
    assert.ok(ignore);
    assert.deepEqual(
      await reports("noConsole", sample(/"noConsole"/), {
        [client]: code,
        [library]: code,
        [mixed]: `${ignore}\n${code}`,
      }),
      [library],
    );
  });

  test("the noShadow sample leaves out bundled libraries only", async () => {
    const code =
      "define([], () => {\n\tconst a = 1;\n\treturn [a, (a) => a];\n});\n";
    const own = `${SCRIPTS}/lib/own.js`;
    assert.deepEqual(
      await reports("noShadow", sample(/"noShadow": "off"/), {
        [own]: code,
        [`${SCRIPTS}/lib/vendor/bundle.js`]: code,
      }),
      [own],
    );
  });

  test("the files.includes sample leaves out bundled libraries only", async () => {
    const code =
      "define([], () => {\n\tconst a = 1;\n\treturn [a, (a) => a];\n});\n";
    const own = `${SCRIPTS}/lib/own.js`;
    assert.deepEqual(
      await reports("noShadow", sample(/"files"[\s\S]*lib\/vendor/), {
        [own]: code,
        [`${SCRIPTS}/lib/vendor/bundle.js`]: code,
      }),
      [own],
    );
  });

  describe("noSecrets", { concurrency: true }, () => {
    // Generated for this test, in no real format.
    const token = `export const key = "${"9f3a7c51e8b24d60"}${"a1f7c3925be8d046"}";\n`;
    /** [file, severity] of noSecrets' reports. */
    const found = async (config: string, files: Record<string, string>) =>
      (await lintProject(config, files))
        .filter((d) => d.category === "lint/security/noSecrets")
        .map((d) => [d.file, d.severity]);

    test("recommended reports a random token as info, and an ignore comment accepts it", async () => {
      const comment = /^\/\/ biome-ignore lint\/security\/noSecrets:.*$/m;
      const ignore = comment.exec(
        read("docs/adopting-in-an-existing-project.md"),
      )?.[0];
      assert.ok(ignore);
      const files = { "accepted.js": `${ignore}\n${token}`, "token.js": token };
      assert.deepEqual(await found(MAIN, files), [["token.js", "info"]]);
    });

    test("the severity sample makes it an error", async () => {
      assert.deepEqual(
        await found(sample(/"noSecrets": "error"/), { "token.js": token }),
        [["token.js", "error"]],
      );
    });

    test("the threshold sample leaves only the formats Biome knows", async () => {
      assert.deepEqual(
        await found(sample(/"entropyThreshold": 100/), {
          // AWS's documented example key id.
          "known.js": 'export const id = "AKIAIOSFODNN7EXAMPLE";\n',
          "token.js": token,
        }),
        [["known.js", "info"]],
      );
    });

    test("the noHardcodedSecrets sample adds it to recommended", async () => {
      const config = sample(/"plugins": \["[^"]*\/noHardcodedSecrets"\]/);
      const files = {
        // A NetSuite tag with a value no version has, which recommended reports.
        "tag.js": "/**\n * @NApiVersion 9.9\n */\ndefine([], () => ({}));\n",
        "word.js": 'export const password = "hunter2";\n',
      };
      const plugin = async (main: string) => [
        ...new Set(
          (await lintProject(main, files))
            .filter((d) => d.category === "plugin")
            .map((d) => d.file),
        ),
      ];
      assert.deepEqual(await plugin(MAIN), ["tag.js"]);
      assert.deepEqual(await plugin(config), ["tag.js", "word.js"]);
    });
  });
});
