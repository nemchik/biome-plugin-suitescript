import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const github = fileURLToPath(new URL("../.github/", import.meta.url));

/** Every workflow and composite action file under .github/. */
function actionFiles(): string[] {
  const files: string[] = [];
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) walk(path);
      else if (/\.ya?ml$/.test(entry.name) && /workflows|actions/.test(path))
        files.push(path);
    }
  };
  walk(github);
  return files;
}

/** The `uses:` references that are not local (`./...`). */
export function externalUses(text: string): string[] {
  return [...text.matchAll(/^\s*(?:-\s*)?uses:\s*(\S.*)$/gm)]
    .map((match) => (match[1] ?? "").trim())
    .filter((value) => !value.startsWith("./"));
}

test("every external action is pinned to a commit SHA with its semver in a trailing comment", () => {
  const unpinned: string[] = [];
  for (const file of actionFiles()) {
    for (const use of externalUses(readFileSync(file, "utf8"))) {
      if (!/^[\w.-]+\/[\w./-]+@[0-9a-f]{40} # v\d+\.\d+\.\d+$/.test(use)) {
        unpinned.push(`${file}: ${use}`);
      }
    }
  }
  assert.deepEqual(unpinned, []);
});

test("the pin check rejects a tag reference and a missing version comment", () => {
  assert.deepEqual(externalUses("- uses: actions/checkout@v4"), [
    "actions/checkout@v4",
  ]);
  assert.deepEqual(externalUses("- uses: ./.github/actions/setup"), []);
});

test("only ci and code-quality accept the SuiteCloud SDK license (ADR 0008)", () => {
  const accepting = actionFiles()
    .filter((file) =>
      /suitecloud-sdk:\s*["']?true["']?/.test(readFileSync(file, "utf8")),
    )
    .map((file) => basename(file))
    .sort();
  assert.deepEqual(accepting, ["ci.yml", "code-quality.yml"]);
});

test("only the setup action sets the license variable, off by default, and skips scripts otherwise (ADR 0008)", () => {
  const setters = actionFiles()
    .filter((file) =>
      readFileSync(file, "utf8").includes("SUITECLOUD_CLI_ACCEPT_LICENSE"),
    )
    .map((file) => basename(file));
  assert.deepEqual(setters, ["action.yml"]);

  const setup = readFileSync(
    join(github, "actions", "setup", "action.yml"),
    "utf8",
  );
  assert.match(setup, /suitecloud-sdk:[\s\S]*?default: "false"/);
  assert.match(setup, /npm ci --ignore-scripts/);
});

test("ci runs weekly with only the latest Biome, and with all three on every other event", () => {
  const workflow = readFileSync(join(github, "workflows", "ci.yml"), "utf8");
  assert.match(
    workflow,
    /^ {2}schedule:\r?\n {4}- cron: "\d+ \d+ \* \* 1"\r?$/m,
  );
  const biome = workflow.match(/^ {8}biome: (.*?)\r?$/m)?.[1];
  assert.equal(
    biome,
    `\${{ fromJSON(github.event_name == 'schedule' && '["latest"]' || '["oldest", "locked", "latest"]') }}`,
  );
});

test("the PR title check runs on every title change under a stable job name a ruleset can require", () => {
  const workflow = readFileSync(
    join(github, "workflows", "pr-title.yml"),
    "utf8",
  );
  assert.match(
    workflow,
    /pull_request:\s*\n\s*types:\s*\[opened, edited, reopened, synchronize\]/,
  );
  assert.match(workflow, /^ {2}pr-title:\r?\n {4}name: PR title\r?$/m);
  assert.match(workflow, /uses: amannn\/action-semantic-pull-request@/);
});

test("the breaking notes check runs on every title and text change, read-only, and puts no pull request text in a shell command", () => {
  const workflow = readFileSync(
    join(github, "workflows", "breaking-notes.yml"),
    "utf8",
  );
  assert.match(
    workflow,
    /pull_request:\s*\n\s*branches: \[main\]\s*\n\s*types:\s*\[opened, edited, reopened, synchronize\]/,
  );
  assert.match(workflow, /^ {2}breaking-notes:\r?\n {4}name: Breaking notes/m);
  assert.doesNotMatch(workflow, /pull_request_target:|: write/);
  assert.deepEqual(
    [...workflow.matchAll(/\$\{\{\s*(.*?)\s*\}\}/g)].map((match) => match[1]),
    ["github.token", "inputs.pull-request || github.event.pull_request.number"],
  );
});
