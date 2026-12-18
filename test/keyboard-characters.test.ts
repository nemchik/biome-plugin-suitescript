import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));

// The maintainer's rule: docs, code and tests hold only characters typed on a
// keyboard (printable ASCII, newline and tab). A character that is itself the
// evidence is written as an escape (`\u202f`), and pasted tool output has its
// symbols transcribed (`[ok]` for a check mark), each said on the page.
const PATHS = [
  "README.md",
  "CONTRIBUTING.md",
  "GLOSSARY.md",
  "AGENTS.md",
  "docs",
  "scripts",
  "src",
  "test",
  "verification",
];

// A file that must keep a non-keyboard character, with the reason. Keep it empty
// if you can.
const ALLOWED: Record<string, string> = {};

test("tracked docs, code and tests hold keyboard characters only", () => {
  const listed = spawnSync("git", ["ls-files", "-z", "--", ...PATHS], {
    cwd: root,
    encoding: "utf8",
  });
  assert.equal(listed.status, 0, listed.stderr);
  const files = listed.stdout.split("\0").filter(Boolean);
  assert.ok(files.length > 0);
  for (const file of files) {
    if (Object.hasOwn(ALLOWED, file)) continue;
    const lines = readFileSync(`${root}/${file}`, "utf8").split("\n");
    lines.forEach((line, index) => {
      const bad = /[^\t\r\x20-\x7e]/.exec(line);
      assert.equal(
        bad,
        null,
        `${file}:${index + 1} has U+${bad?.[0].codePointAt(0)?.toString(16).toUpperCase().padStart(4, "0")}: use a keyboard character, or an escape such as \\u202f where the character is the evidence`,
      );
    });
  }
});

test("the keyboard-character allowlist names files that exist and gives a reason", () => {
  for (const [file, reason] of Object.entries(ALLOWED)) {
    assert.ok(reason.trim(), `${file} needs a reason`);
    assert.ok(readFileSync(`${root}/${file}`), file);
  }
});
