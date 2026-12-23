// `npm run breaking-notes` (scripts/breaking-notes.ts): which breaking notes release-please keeps
// from a squash merge. The squash messages have the form GitHub writes.
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
  checkPullRequest,
  declaredNotes,
  type PullRequest,
} from "../scripts/breaking-notes.ts";

const CO_AUTHORS = "\n\n---------\n\nCo-authored-by: A <a@example.com>";

/** The pull request GitHub would squash under the setting "commit messages". */
function pullRequest(
  title: string,
  commits: string[],
  rest: Partial<PullRequest> = {},
): PullRequest {
  const [only = "", ...more] = commits;
  const [subject = "", ...lines] = only.split("\n");
  return {
    body: "What and why.",
    commits,
    number: 7,
    squashBody: more.length
      ? commits.map((message) => `* ${message}`).join("\n\n")
      : lines.join("\n").trim(),
    squashTitle: `${more.length ? title : subject} (#7)`,
    title,
    ...rest,
  };
}

const check = (pr: PullRequest) => checkPullRequest(pr, "2.0.0");

const REMOVE_A = "feat(rules)!: delete noA\n\nBREAKING CHANGE: noA is gone.";
const REMOVE_B =
  "feat(rules)!: delete noB\n\nBREAKING CHANGE: noB is gone. Use:\n- noC\n- noD";
const block = (text: string) =>
  `Why.\n\nBEGIN_COMMIT_OVERRIDE\n${text}\nEND_COMMIT_OVERRIDE\n\nMore.`;

describe("without an override block", () => {
  test("a branch with two breaking commits loses a note, and the problem names it", async () => {
    const { problems } = await check(
      pullRequest("feat!: delete two rules", [REMOVE_A, REMOVE_B]),
    );
    assert.deepEqual(problems, [
      "The changelog would lose a breaking note: noB is gone. Use: - noC - noD\n  from the commit: feat(rules)!: delete noB",
    ]);
  });

  test("a `!` commit without a footer loses its subject under a title that is not breaking", async () => {
    const { problems } = await check(
      pullRequest("feat: tidy up", ["feat!: delete noA", "docs: say so"]),
    );
    assert.equal(problems.length, 1);
    assert.match(problems[0] ?? "", /breaking note: delete noA\n/);
  });

  test("a branch keeps its only breaking note, and the changelog shows it", async () => {
    const { changelog, problems } = await check(
      pullRequest("feat!: delete noA", [REMOVE_A, "docs: say so"]),
    );
    assert.deepEqual(problems, []);
    assert.match(changelog, /^## \[3\.0\.0\]/);
    assert.match(changelog, /BREAKING CHANGES\n\n\* noA is gone\./);
  });

  test("a branch with one commit keeps its note", async () => {
    const { problems } = await check(pullRequest("unused", [REMOVE_B]));
    assert.deepEqual(problems, []);
  });

  test("a branch without a breaking commit passes", async () => {
    const { changelog, problems } = await check(
      pullRequest("fix: two bugs", ["fix: one", "fix: two"]),
    );
    assert.deepEqual(problems, []);
    assert.match(changelog, /^## \[2\.0\.1\]/);
  });

  test("the title alone as the squash message loses the notes of the commits", async () => {
    const { problems } = await check(
      pullRequest("feat!: delete two rules", [REMOVE_A, REMOVE_B], {
        squashBody: "",
      }),
    );
    assert.equal(problems.length, 2);
  });

  test("a note that survives only when GitHub adds the co-authors is lost", async () => {
    const commit =
      "feat: x\n\nBREAKING CHANGE: these are gone:\n  - noA\n  - noB";
    const pr = pullRequest("unused", [commit]);
    pr.squashBody += CO_AUTHORS;
    assert.equal((await check(pr)).problems.length, 1);
  });

  test("a lost note that starts another commit's note is still lost", async () => {
    const { problems } = await check(
      pullRequest("feat!: delete noFooBar", [
        "feat!: delete noFoo",
        "feat!: delete noFooBar",
      ]),
    );
    assert.equal(problems.length, 1);
    assert.match(problems[0] ?? "", /breaking note: delete noFoo\n/);
  });

  test("a note cut short is lost: a list after a blank line, or a second line in a footer", async () => {
    for (const note of [
      "these are gone:\n\n- noA\n- noB",
      "noA is gone.\nMigration: use noB.",
    ]) {
      const commit = `feat: x\n\nBREAKING CHANGE: ${note}`;
      const { problems } = await check(pullRequest("unused", [commit]));
      assert.equal(problems.length, 1, note);
    }
  });

  test("a breaking title of a one-commit branch is lost when GitHub is set to take the commit's subject", async () => {
    const { problems } = await check(
      pullRequest("feat!: delete noA", ["feat: delete noA"]),
    );
    assert.deepEqual(problems, [
      "The changelog would have no breaking note, but the title is breaking: feat!: delete noA",
    ]);
  });

  test("a breaking title is lost when the squash message ends in an empty footer", async () => {
    const { problems } = await check(
      pullRequest("feat!: delete noA", [
        "feat: delete noA",
        "docs: say so\n\nBREAKING CHANGE:",
      ]),
    );
    assert.equal(problems.length, 1);
    assert.match(problems[0] ?? "", /the title is breaking/);
  });

  test("trailers right below a note are not part of it", async () => {
    const commit = `${REMOVE_A}\nCloses #1\nCo-Authored-By: A <a@example.com>`;
    for (const commits of [[commit], [commit, "docs: say so"]]) {
      const { problems } = await check(pullRequest("feat!: x", commits));
      assert.deepEqual(problems, []);
    }
  });
});

describe("with an override block", () => {
  const commits = [REMOVE_A, REMOVE_B];
  const withBody = (body: string) =>
    check(pullRequest("feat!: delete two rules", commits, { body }));

  test("the block's notes replace the ones the squash message loses", async () => {
    const { changelog, problems } = await withBody(
      block(
        "feat(rules): delete noA\n\nBREAKING CHANGE: noA is gone.\n\nfeat(rules): delete noB\n\nBREAKING CHANGE: noB is gone.",
      ).replaceAll("\n", "\r\n"),
    );
    assert.deepEqual(problems, []);
    assert.match(changelog, /\* \*\*rules:\*\* noA is gone\./);
    assert.match(changelog, /\* \*\*rules:\*\* noB is gone\./);
  });

  test("a block without a breaking note fails when the branch has one", async () => {
    const { problems } = await withBody(block("feat: delete two rules"));
    assert.deepEqual(problems, [
      "The pull request has a breaking commit or title, but the override block has no breaking note.",
    ]);
  });

  test("a block that loses its own note fails: release-please does not cut at `type!:`", async () => {
    const { problems } = await withBody(block(`${REMOVE_A}\n\n${REMOVE_B}`));
    assert.equal(problems.length, 1);
    assert.match(problems[0] ?? "", /loses its breaking note: noB is gone\./);
  });

  test("a block release-please cannot parse fails", async () => {
    const { problems } = await withBody(block("Delete two rules"));
    assert.match(problems.join("\n"), /cannot read the override block/);
  });

  test("a marker named before the block fails", async () => {
    const { problems } = await withBody(
      `The BEGIN_COMMIT_OVERRIDE block is below.\n\n${block("feat!: delete two rules")}`,
    );
    assert.match(problems[0] ?? "", /BEGIN_COMMIT_OVERRIDE 2 times/);
  });

  test("an end marker named inside the block fails", async () => {
    const { problems } = await withBody(
      block(
        "feat: a\n\nBREAKING CHANGE: a is gone.\n\nfix: name END_COMMIT_OVERRIDE\n\nfeat: b\n\nBREAKING CHANGE: b is gone.",
      ),
    );
    assert.match(problems[0] ?? "", /END_COMMIT_OVERRIDE more than once/);
  });

  test("a block with fewer notes than the branch passes, and the notice lists the branch's", async () => {
    const { notice, problems } = await withBody(
      block("feat: delete noA\n\nBREAKING CHANGE: noA is gone."),
    );
    assert.deepEqual(problems, []);
    assert.equal(
      notice,
      "The branch declares 2 breaking notes and the override block has 1. The branch's:\n- noA is gone.\n- noB is gone. Use: - noC - noD",
    );
  });

  test("the breaking title of a one-commit branch needs a breaking note in the block", async () => {
    const { problems } = await check(
      pullRequest("feat!: delete noA", ["feat: delete noA"], {
        body: block("feat: delete noA"),
      }),
    );
    assert.equal(problems.length, 1);
  });

  test("a breaking title needs a breaking note in the block", async () => {
    const { problems } = await check(
      pullRequest("feat!: delete noA", ["feat: delete noA", "fix: b"], {
        body: block("feat: delete noA"),
      }),
    );
    assert.equal(problems.length, 1);
  });

  test("a marker named without a block fails", async () => {
    const { problems } = await withBody("See BEGIN_COMMIT_OVERRIDE.");
    assert.match(problems[0] ?? "", /^No END_COMMIT_OVERRIDE follows/);
  });

  test("an empty block fails", async () => {
    const { problems } = await withBody(block(""));
    assert.match(problems[0] ?? "", /block is empty/);
  });
});

test("declaredNotes reads every footer, or the subject of a `!` header without one", () => {
  assert.deepEqual(declaredNotes("feat: a\n\nBREAKING CHANGE is a word"), []);
  assert.deepEqual(declaredNotes("feat(x)!: a b"), ["a b"]);
  assert.deepEqual(
    declaredNotes(
      "feat!: a\n\nBREAKING CHANGE: one\nwraps\nBREAKING-CHANGE: two\nCo-Authored-By: A\n\nBREAKING CHANGE: three\n\nnot this",
    ),
    ["one wraps", "two", "three"],
  );
  assert.deepEqual(
    declaredNotes(
      "fix: a\nrule-change!: b\n\nNote: c\n\nBREAKING CHANGE: d\n\nfeat!: e",
    ),
    ["d", "e"],
  );
});
