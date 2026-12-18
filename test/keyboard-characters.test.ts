import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));

// The maintainer's rule: every tracked file holds only characters typed on a
// keyboard (printable ASCII, newline and tab). A character that is itself the
// evidence is written as an escape (`\u202f`), and pasted tool output has its
// symbols transcribed (`[ok]` for a check mark), each said on the page
// (docs/verification/automation.md, lesson 31).
//
// Not checked: `.agents/` holds vendored Oracle and third-party skills, managed by
// `npm run skills:*`, not edited here; `package-lock.json` is written by npm;
// `CHANGELOG.md` is written by release-please, whose breaking-change heading
// carries a warning sign; and binary files (a binary extension, or bytes that
// are not UTF-8 text).
const SKIPPED = [/^\.agents\//, /^package-lock\.json$/, /^CHANGELOG\.md$/];
const BINARY = /\.(?:png|jpe?g|gif|ico|webp|pdf|zip|gz|tgz|woff2?|ttf|eot)$/i;

// A file that must keep a non-keyboard character, with the reason. Keep it empty
// if you can.
const ALLOWED: Record<string, string> = {};

const utf8 = new TextDecoder("utf-8", { fatal: true });

const text = (file: string): string | undefined => {
  try {
    return utf8.decode(readFileSync(`${root}/${file}`));
  } catch {
    return undefined;
  }
};

test("tracked files hold keyboard characters only", () => {
  const listed = spawnSync("git", ["ls-files", "-z"], {
    cwd: root,
    encoding: "utf8",
  });
  assert.equal(listed.status, 0, listed.stderr);
  const files = listed.stdout
    .split("\0")
    .filter(Boolean)
    .filter((file) => !SKIPPED.some((skip) => skip.test(file)))
    .filter((file) => !BINARY.test(file));
  assert.ok(files.length > 0);
  for (const file of files) {
    if (Object.hasOwn(ALLOWED, file)) continue;
    const content = text(file);
    if (content === undefined) continue;
    content.split("\n").forEach((line, index) => {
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
    assert.ok(
      existsSync(`${root}/${file}`),
      `${file} is in the keyboard-character allowlist but does not exist`,
    );
  }
});
