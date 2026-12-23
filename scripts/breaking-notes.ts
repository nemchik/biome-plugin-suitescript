// Checks that the changelog keeps every breaking note of a pull request once it is squash-merged:
// `npm run breaking-notes -- <pull request number>`. docs/maintaining.md says what to do
// when it fails. It needs `gh`, signed in, and changes nothing.
//
// GitHub is asked for the squash message it would write, so the repository's squash settings are
// the live ones. release-please's own parser then reads that message, or the pull request's
// override block: it cuts either into commits only at a blank line followed by `type: ` or
// `type(scope): `, never `type!: ` or GitHub's `* type: `, and keeps one breaking note for each.
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { DefaultChangelogNotes } from "release-please/build/src/changelog-notes/default.js";
import { parseConventionalCommits } from "release-please/build/src/commit.js";
import { Version } from "release-please/build/src/version.js";
import { DefaultVersioningStrategy } from "release-please/build/src/versioning-strategies/default.js";

const BEGIN = "BEGIN_COMMIT_OVERRIDE";
const END = "END_COMMIT_OVERRIDE";

export interface PullRequest {
  number: number;
  /** The pull request's text. */
  body: string;
  title: string;
  /** The title of the squash commit: the pull request's title, by the repository's setting (docs/maintaining.md, "Merge settings"). */
  squashTitle: string;
  /** The rest of the squash commit's message. */
  squashBody: string;
  /** The full message of every commit on the branch. */
  commits: readonly string[];
}

export interface Outcome {
  /** What the merge adds to the changelog. */
  changelog: string;
  /** Why the merge must wait. Empty when the changelog keeps every breaking note. */
  problems: string[];
  /** With an override block, how its notes compare with the ones the branch declares. */
  notice?: string;
}

const oneLine = (text: string) => text.replace(/\s+/g, " ").trim();

/** A line that ends a note, such as `Co-Authored-By: A` or `Closes #1`, but not `Migration: use noB`. */
const TRAILER =
  "(?:\\w+(?:-\\w+)+: |(?:[Cc]lose[sd]?|[Ff]ix(?:e[sd])?|[Rr]esolve[sd]?|[Rr]efs?):? #)";

/** A note ends at a trailer, another footer, a marker or a blank line that no list follows. */
const FOOTER = new RegExp(
  `^BREAKING[ -]CHANGE:(.+?)(?=\\n[ \\t]*\\n(?!- )|\\n${TRAILER}|\\nBREAKING CHANGE:|\\nEND_|$(?![\\s\\S]))`,
  "gms",
);

/** What release-please may put after a note: the squash title's number, and trailers right below it. */
const ADDED = new RegExp(`^(?: \\(#\\d+\\))?(?: ${TRAILER}.*)?$`);

const NEXT_COMMIT =
  /\n(?=[\w-]+(?:\([^)\n]*\))?!: )|(?:\n[ \t]*\n|_NESTED_COMMIT[ \t]*\n)(?=(?:feat|fix|docs|style|refactor|perf|test|build|ci|chore|revert)(?:\([^)\n]*\))?: )/;

/**
 * The breaking notes a text declares, each on one line: every `BREAKING CHANGE:` footer, or the
 * subject of a `type!:` header that has no footer. Read without release-please, whose parser drops
 * some of them.
 */
export function declaredNotes(text: string): string[] {
  return text
    .replace(/\r\n/g, "\n")
    .split(NEXT_COMMIT)
    .flatMap((commit) => {
      const notes = [...commit.matchAll(FOOTER)].map((match) =>
        oneLine(match[1] ?? ""),
      );
      if (notes.length) return notes;
      const subject = /^[\w-]+(?:\([^)\n]*\))?!:(.+)/.exec(commit)?.[1];
      return subject ? [oneLine(subject)] : [];
    });
}

/** The notes a text declares that are not whole among the ones release-please kept. */
function lostNotes(text: string, kept: readonly string[]): string[] {
  return declaredNotes(text).filter(
    (note) =>
      !kept.some(
        (whole) =>
          whole.startsWith(note) && ADDED.test(whole.slice(note.length)),
      ),
  );
}

/** What release-please reads from a squash commit, and why it could not read a part of it. */
function parse(message: string, pullRequest: PullRequest) {
  const errors: string[] = [];
  const log = (line: string) => {
    errors.push(line);
  };
  const commits = parseConventionalCommits(
    [
      {
        files: [],
        message,
        pullRequest: {
          baseBranchName: "main",
          body: pullRequest.body,
          files: [],
          headBranchName: "",
          labels: [],
          number: pullRequest.number,
          title: pullRequest.squashTitle,
        },
        sha: "0".repeat(40),
      },
    ],
    { debug: log, error: log, info: log, trace: log, warn: log },
  );
  const notes = commits
    .flatMap((commit) => commit.notes)
    .filter((note) => note.title === "BREAKING CHANGE")
    .map((note) => oneLine(note.text));
  return { commits, errors, notes };
}

/** What is wrong with the pull request's override block, or undefined when it has none. */
function overrideProblems(
  pullRequest: PullRequest,
  parsed: ReturnType<typeof parse>,
): string[] | undefined {
  const [, section, ...more] = pullRequest.body.split(BEGIN);
  if (section === undefined) return undefined;
  const problems: string[] = [];
  if (more.length) {
    problems.push(
      `The pull request's text has ${BEGIN} ${more.length + 1} times. release-please reads what follows the first one, so keep only the one that starts the block.`,
    );
  }
  if (pullRequest.body.split(END).length > 2) {
    problems.push(
      `The pull request's text has ${END} more than once. release-please stops at the first one after ${BEGIN}, so keep only the one that ends the block.`,
    );
  }
  if (!section.includes(END)) {
    problems.push(
      `No ${END} follows the first ${BEGIN}, so release-please reads all the text after it.`,
    );
  }
  const block = (section.split(END)[0] ?? "").trim();
  if (!block) {
    problems.push(
      "The override block is empty, so release-please ignores it. Fill it in or delete it.",
    );
  }
  for (const error of parsed.errors) {
    problems.push(`release-please cannot read the override block: ${error}`);
  }
  for (const note of lostNotes(block, parsed.notes)) {
    problems.push(`The override block loses its breaking note: ${note}`);
  }
  const texts = [
    pullRequest.title,
    pullRequest.squashTitle,
    ...pullRequest.commits,
  ];
  if (
    !parsed.notes.length &&
    texts.some((text) => declaredNotes(text).length)
  ) {
    problems.push(
      "The pull request has a breaking commit or title, but the override block has no breaking note.",
    );
  }
  return problems;
}

/** Checks a pull request, and writes the changelog its merge would add to `version`. */
export async function checkPullRequest(
  pullRequest: PullRequest,
  version: string,
): Promise<Outcome> {
  const message = `${pullRequest.squashTitle}\n\n${pullRequest.squashBody}`;
  const parsed = parse(message, pullRequest);
  let problems = overrideProblems(pullRequest, parsed);
  let notice: string | undefined;
  if (!problems) {
    // GitHub ends some squash commits with the co-authors under a line of dashes and leaves them
    // out of others, and release-please reads the last footer differently without them.
    const bare = message
      .trimEnd()
      .replace(/\n-{9}(?:\n+Co-authored-by: .*)+$/i, "");
    const lost = [message, bare].flatMap((text) => {
      const { notes } = parse(text, pullRequest);
      const fromCommits = pullRequest.commits.flatMap((commit) =>
        lostNotes(commit, notes).map(
          (note) =>
            `The changelog would lose a breaking note: ${note}\n  from the commit: ${commit.split("\n")[0]}`,
        ),
      );
      const title = [pullRequest.title, pullRequest.squashTitle].find(
        (candidate) => declaredNotes(candidate).length,
      );
      if (notes.length || fromCommits.length || !title) return fromCommits;
      return [
        `The changelog would have no breaking note, but the title is breaking: ${title}`,
      ];
    });
    problems = [...new Set(lost)];
  } else {
    const declared = pullRequest.commits.flatMap(declaredNotes);
    if (declared.length) {
      const list = declared.map((note) => `\n- ${note}`).join("");
      notice = `The branch declares ${declared.length} breaking notes and the override block has ${parsed.notes.length}. The branch's:${list}`;
    }
  }

  const current = Version.parse(version);
  const next = new DefaultVersioningStrategy().bump(current, parsed.commits);
  const tag = (at: Version) => `biome-plugin-suitescript-v${at}`;
  const changelog = await new DefaultChangelogNotes().buildNotes(
    parsed.commits,
    {
      commits: [],
      currentTag: tag(next),
      owner: "nemchik",
      previousTag: tag(current),
      repository: "biome-plugin-suitescript",
      targetBranch: "main",
      version: next.toString(),
    },
  );
  return notice ? { changelog, notice, problems } : { changelog, problems };
}

const QUERY = `query($owner: String!, $name: String!, $number: Int!, $endCursor: String) {
  repository(owner: $owner, name: $name) {
    pullRequest(number: $number) {
      title
      body
      viewerMergeHeadlineText(mergeType: SQUASH)
      viewerMergeBodyText(mergeType: SQUASH)
      commits(first: 100, after: $endCursor) {
        nodes { commit { message } }
        pageInfo { hasNextPage endCursor }
      }
    }
  }
}`;

interface Page {
  data: {
    repository: {
      pullRequest: {
        title: string;
        body: string;
        viewerMergeHeadlineText: string;
        viewerMergeBodyText: string;
        commits: { nodes: { commit: { message: string } }[] };
      };
    };
  };
}

function fetchPullRequest(number: number): PullRequest {
  const pages: Page[] = JSON.parse(
    execFileSync(
      "gh",
      [
        ...["api", "graphql", "--paginate", "--slurp"],
        ...["-F", "owner={owner}", "-F", "name={repo}"],
        ...["-F", `number=${number}`, "-f", `query=${QUERY}`],
      ],
      { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 },
    ),
  );
  const found = pages.map((page) => page.data.repository.pullRequest);
  const [first] = found;
  if (!first) throw new Error(`GitHub returned nothing for #${number}.`);
  return {
    body: first.body,
    commits: found.flatMap((page) =>
      page.commits.nodes.map((node) => node.commit.message),
    ),
    number,
    squashBody: first.viewerMergeBodyText,
    squashTitle: first.viewerMergeHeadlineText,
    title: first.title,
  };
}

async function main(): Promise<void> {
  const [, , number = ""] = process.argv;
  if (!/^[1-9]\d*$/.test(number)) {
    throw new Error("Usage: npm run breaking-notes -- <pull request number>");
  }
  const manifest = new URL("../.release-please-manifest.json", import.meta.url);
  const version: string = JSON.parse(readFileSync(manifest, "utf8"))["."];
  const pullRequest = fetchPullRequest(Number(number));
  const { changelog, notice, problems } = await checkPullRequest(
    pullRequest,
    version,
  );

  // What follows quotes the pull request, and GitHub Actions obeys any line that starts with `::`.
  if (process.env.GITHUB_ACTIONS) {
    console.log(`::stop-commands::${randomUUID()}`);
  }
  console.log(`The squash commit:\n\n${pullRequest.squashTitle}\n`);
  console.log(`${pullRequest.squashBody}\n`);
  console.log(`The changelog this merge would produce:\n\n${changelog}\n`);
  if (notice) console.log(`${notice}\n`);
  if (problems.length) {
    console.log(`${problems.join("\n")}\n`);
    console.log('See docs/maintaining.md, "Breaking notes".');
    process.exitCode = 1;
  } else {
    console.log(
      notice
        ? "release-please reads the override block without a problem."
        : "The changelog keeps every breaking note.",
    );
  }
}

if (import.meta.main) await main();
