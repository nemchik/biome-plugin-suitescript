import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import {
  citationsIn,
  renderEvidenceIndex,
  resultSlugs,
  titleOf,
} from "../scripts/evidence-index.ts";
import { RULES } from "../scripts/rule-sources.ts";
import { movedIn2 } from "./helpers.ts";

const root = fileURLToPath(new URL("../", import.meta.url));
const verification = join(root, "docs", "verification");
const results = join(verification, "results");
const read = (path: string) =>
  readFileSync(path, "utf8").replace(/\r\n/g, "\n");
/** The results pages, without their index (README.md). */
const resultPages = resultSlugs().map((slug) => `${slug}.md`);

/** The tags this repository registers with the suitescript-verify package. */
const ownTags = ["contradiction", "rule", "tooling"];

/**
 * The 1.x rules that 2.0 renamed or deleted. Probes still name them: a probe is a dated
 * record, its results page holds the same script, and an edit changes the deployed
 * runner's build fingerprint.
 */
const moved = movedIn2();

/** Reads the tags this repository owns from a probe's leading JSDoc block. */
function parseProbe(slug: string, source: string) {
  const block = /^\s*\/\*\*([\s\S]*?)\*\//.exec(source)?.[1] ?? "";
  const tags = (name: string) =>
    [...block.matchAll(new RegExp(`@${name}\\b[ \\t]*([^\\n*]*)`, "g"))].map(
      (match) => (match[1] ?? "").trim(),
    );
  return {
    contradictions: tags("contradiction").filter(Boolean),
    rules: tags("rule").filter(Boolean),
    scriptType: tags("scriptType")[0] ?? "",
    slug,
    tooling: tags("tooling").length > 0,
  };
}

const contradictions = read(join(verification, "contradictions.md"));
const sections = contradictions
  .split(/^(?=### C-\d{3}$)/m)
  .filter((section) => section.startsWith("### C-"))
  .map((section) => {
    const field = (name: string) =>
      new RegExp(`^- \\*\\*${name}:\\*\\* (.*)$`, "m").exec(section)?.[1] ?? "";
    return {
      id: /^### (C-\d{3})/.exec(section)?.[1] ?? "",
      link: field("Results or issue"),
      status: field("Status"),
    };
  });
const ids = new Set(sections.map((entry) => entry.id));

/** Files whose text may cite a results page or a contradiction id. */
function citing(): string[] {
  const files = [join(root, "README.md"), join(root, "AGENTS.md")];
  const walk = (dir: string, extensions: string[]) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) walk(path, extensions);
      else if (extensions.some((ext) => entry.name.endsWith(ext)))
        files.push(path);
    }
  };
  walk(join(root, "docs"), [".md"]);
  walk(join(root, "src", "rules"), [".ts", ".grit"]);
  walk(join(root, "scripts", "rules"), [".ts"]);
  return files;
}

test("contradictions.md lists unique ids with a known status", () => {
  assert.ok(sections.length > 0, "no contradiction sections found");
  assert.equal(ids.size, sections.length, "a contradiction id is repeated");
  for (const { id, status } of sections) {
    assert.match(status, /^(unverified|verified|not testable)$/, id);
  }
});

test("a verified contradiction links its results page, an unverified one has an issue", () => {
  for (const { id, link, status } of sections) {
    if (status === "verified") {
      assert.match(
        link,
        /results\/[a-z0-9-]+\.md/,
        `${id} is verified without a results page`,
      );
    }
    if (status === "unverified") {
      assert.match(link, /#\d+/, `${id} is unverified without an issue`);
    }
  }
});

test("every cited results page and contradiction id exists", () => {
  for (const file of citing()) {
    const text = read(file);
    const name = relative(root, file).replace(/\\/g, "/");
    // A results page in another repository is a URL, not a citation of ours.
    const local = text.replace(/https?:\/\/[^\s)]+/g, "");
    for (const match of local.matchAll(/results\/([a-z0-9-]+)\.md/g)) {
      assert.ok(
        existsSync(join(results, `${match[1]}.md`)),
        `${name} cites docs/verification/results/${match[1]}.md, which does not exist`,
      );
    }
    for (const match of text.matchAll(/\bC-\d{3}\b/g)) {
      assert.ok(
        ids.has(match[0]),
        `${name} cites ${match[0]}, which is not in docs/verification/contradictions.md`,
      );
    }
  }
});

test("a link to the type definitions repository is pinned to a commit", () => {
  const link =
    /https:\/\/github\.com\/headintheclouddev\/typings-suitescript-2\.1\/(?:blob|tree)\/([^/\s)]+)/g;
  for (const file of citing()) {
    const name = relative(root, file).replace(/\\/g, "/");
    for (const match of read(file).matchAll(link)) {
      assert.match(
        match[1] ?? "",
        /^[a-f0-9]{40}$/,
        `${name} links the type definitions repository at ${match[1]}: use a commit permalink (press y on GitHub)`,
      );
    }
  }
});

test("every results page has the required fields and sections", () => {
  assert.ok(resultPages.length > 0);
  for (const page of resultPages) {
    const text = read(join(results, page));
    assert.match(
      text,
      /\*\*NetSuite version:\*\* \d{4}\.\d/,
      `${page}: NetSuite version`,
    );
    for (const field of ["Date", "Method", "Contradictions settled"]) {
      assert.ok(text.includes(`**${field}:**`), `${page}: ${field}`);
    }
    for (const heading of ["Test", "Results", "Explanation", "Decision"]) {
      assert.ok(text.includes(`\n## ${heading}\n`), `${page}: ## ${heading}`);
    }
  }
});

test("the index of the results pages is up to date (run npm run docs)", () => {
  assert.equal(
    read(join(results, "README.md")),
    renderEvidenceIndex(),
    "docs/verification/results/README.md is stale",
  );
});

test("a results page's title is the H1 on its first line", () => {
  assert.equal(titleOf("a-page", "# The title\n\n# Another\n"), "The title");
  for (const text of ["\n# Late\n", "Text\n# In a script\n", "## Lower\n"])
    assert.throws(() => titleOf("a-page", text), /a-page\.md has no title/);
});

test("a citation is a page's path or file name, not a page in another repository", () => {
  const citations = citationsIn([
    ["path", "// see docs/verification/results/util-each.md\n"],
    ["name", "// (globals-log-util.md, util-each.md)"],
    ["url", "https://example.com/results/util-each.md"],
  ]);
  assert.deepEqual([...(citations.get("util-each") ?? [])], ["path", "name"]);
  assert.deepEqual([...(citations.get("globals-log-util") ?? [])], ["name"]);
});

test("the index names the src/lib modules that cite a page", () => {
  const lines = renderEvidenceIndex().split("\n");
  for (const slug of ["server-globals", "umd-define-amd"]) {
    const line = lines.find((text) => text.startsWith(`- [${slug}]`)) ?? "";
    assert.match(line, /\(.*global-checks\.ts.*\)$/, slug);
  }
});

test("verification pages never include an account number or id", () => {
  const account =
    /\b\d{5,8}_(?:SB|RP|TSTDRV)\w*\b|\bTSTDRV\d+\b|\/app\/[a-z]+\/[a-z]+\.nl\?[^\s]*\bid=\d{3,}/i;
  const files = [
    join(verification, "README.md"),
    join(verification, "contradictions.md"),
    ...readdirSync(results).map((file) => join(results, file)),
  ];
  for (const file of files) {
    assert.doesNotMatch(
      read(file),
      account,
      `${relative(root, file)} looks like it includes an account number or record id (see docs/verification/README.md)`,
    );
  }
});

// ---------------------------------------------------------------- probes

const probesDir = join(root, "verification", "probes");
const probeFiles = readdirSync(probesDir).filter((file) =>
  file.endsWith(".js"),
);
const slugOf = (file: string) => file.replace(/\.js$/, "");

test("every probe declares its script type and what it verifies", () => {
  assert.ok(probeFiles.length > 0, "no probes found");
  for (const file of probeFiles) {
    const probe = parseProbe(slugOf(file), read(join(probesDir, file)));
    assert.ok(
      ["Restlet", "Suitelet"].includes(probe.scriptType),
      `${file}: @scriptType must be Restlet or Suitelet (the script types the runner hosts)`,
    );
    assert.ok(
      probe.contradictions.length + probe.rules.length > 0 || probe.tooling,
      `${file}: cite a @contradiction or a @rule it verifies, or mark it @tooling`,
    );
    for (const id of probe.contradictions) {
      assert.ok(
        ids.has(id),
        `${file} cites ${id}, which is not in contradictions.md`,
      );
    }
    for (const tag of probe.rules) {
      // A rule that left for one of Biome's, or for nothing, has no file here.
      const rule = moved.has(tag)
        ? moved.get(tag)?.find((name) => Object.hasOwn(RULES, name))
        : tag;
      if (!rule) continue;
      assert.ok(
        existsSync(join(root, "src", "rules", `${rule}.ts`)) ||
          existsSync(join(root, "src", "rules", `${rule}.grit`)),
        `${file} cites rule ${rule}, which does not exist in src/rules`,
      );
    }
  }
});

// Probes written for a deploy that has not run yet: their results page comes
// with their first run. Each results ticket deletes its slugs from the list.
const awaitingFile = join(root, "verification", "awaiting-first-run.txt");
const awaiting = existsSync(awaitingFile)
  ? read(awaitingFile)
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => line && !line.startsWith("#"))
  : [];

test("a probe awaiting its first run exists and has no results page yet", () => {
  assert.deepEqual(
    awaiting,
    [...new Set(awaiting)].sort(),
    "verification/awaiting-first-run.txt lists each slug once, sorted",
  );
  for (const slug of awaiting) {
    assert.ok(
      probeFiles.includes(`${slug}.js`),
      `verification/awaiting-first-run.txt lists ${slug}, which has no probe`,
    );
    assert.ok(
      !existsSync(join(results, `${slug}.md`)),
      `${slug} has a results page now: delete it from verification/awaiting-first-run.txt`,
    );
  }
});

test("every probe has a results page that links back to it", () => {
  for (const file of probeFiles) {
    const slug = slugOf(file);
    if (awaiting.includes(slug)) continue;
    const page = join(results, `${slug}.md`);
    assert.ok(
      existsSync(page),
      `${file} has no docs/verification/results/${slug}.md (run it: npm run verify -- run ${slug} --draft)`,
    );
    assert.ok(
      read(page).includes(`verification/probes/${slug}.js`),
      `${slug}.md does not link its probe verification/probes/${slug}.js`,
    );
  }
});

test("a results page that names a probe names one that exists", () => {
  for (const page of resultPages) {
    const match = /\*\*Probe:\*\* \[([^\]]+)\]/.exec(read(join(results, page)));
    if (match) {
      assert.ok(
        existsSync(join(root, match[1] ?? "")),
        `${page} names probe ${match[1]}, which does not exist`,
      );
    }
  }
});

test("no results page still has a TODO(verify) placeholder", () => {
  for (const page of resultPages) {
    assert.doesNotMatch(
      read(join(results, page)),
      /TODO\(verify\)/,
      `${page} still has a TODO(verify) placeholder`,
    );
  }
});

test("a probe's expected output is valid JSON for a probe that exists", () => {
  for (const file of readdirSync(probesDir).filter((f) =>
    f.endsWith(".expect.json"),
  )) {
    const slug = file.replace(/\.expect\.json$/, "");
    assert.ok(probeFiles.includes(`${slug}.js`), `${file} has no probe`);
    JSON.parse(read(join(probesDir, file)));
  }
});

/** Mirrors the old runner scrub: anything that looks like an identifier. */
const identifierPatterns: Array<[string, RegExp]> = [
  ["an account number", /\b\d{5,8}[_-](?:SB|RP|TSTDRV)\w*\b/i],
  ["an account number", /\bTSTDRV\d+\b/i],
  ["a NetSuite host", /[a-z0-9-]+\.[a-z0-9.-]*netsuite\.com/i],
  ["a JWT", /\beyJ[\w-]{10,}\.[\w-]{10,}\./],
  ["a long hex token", /\b[a-f0-9]{40,}\b/i],
  ["a PEM block", /-----BEGIN [A-Z ]+-----/],
  ["an email address", /[\w.+-]+@[\w-]+\.[\w.-]+/],
];

/** A commit SHA in a GitHub permalink is public, not a token. */
const commitPermalink =
  /https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/(?:blob|tree|commit)\/[a-f0-9]{40}\b/gi;

function identifiers(text: string): string[] {
  const scrubbed = text.replace(commitPermalink, "");
  return identifierPatterns
    .filter(([, pattern]) => pattern.test(scrubbed))
    .map(([label]) => label);
}

test("the identifier check flags account numbers, hosts, tokens and emails", () => {
  for (const sample of [
    "1234567_SB1",
    "TSTDRV123456",
    "acme.app.netsuite.com",
    "eyJhbGciOiJSUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3.c2lnbmF0dXJl",
    "a".repeat(40),
    "-----BEGIN PRIVATE KEY-----",
    "someone@example.com",
  ]) {
    assert.ok(identifiers(sample).length > 0, sample);
  }
  assert.deepEqual(identifiers("N/search returns a result set"), []);
});

test("the identifier check lets a commit permalink to a public repository through", () => {
  assert.deepEqual(
    identifiers(
      `https://github.com/headintheclouddev/typings-suitescript-2.1/blob/${"a".repeat(40)}/verification/results/crypto-hashalg.md`,
    ),
    [],
  );
  assert.deepEqual(identifiers(`token ${"a".repeat(40)}`), [
    "a long hex token",
  ]);
});

test("probes and results pages contain no account number, host, token or email", () => {
  const files = [
    ...probeFiles.map((file) => join(probesDir, file)),
    ...readdirSync(probesDir)
      .filter((file) => file.endsWith(".expect.json"))
      .map((file) => join(probesDir, file)),
    ...readdirSync(results).map((file) => join(results, file)),
  ];
  for (const file of files) {
    assert.deepEqual(
      identifiers(read(file)),
      [],
      `${relative(root, file)} looks like it contains an identifier`,
    );
  }
});

// ------------------------------------------------- the suitescript-verify package

test("the verification .env holds layout keys and registers this repository's tags", () => {
  const env = read(join(root, "verification", ".env"));
  const tags = /^SUITESCRIPT_VERIFY_EXTRA_TAGS=(.*)$/m.exec(env)?.[1] ?? "";
  assert.deepEqual(
    tags
      .split(",")
      .map((tag) => tag.trim())
      .sort(),
    ownTags,
  );
  for (const line of env.split(/\r?\n/).filter((l) => /^[A-Z]/.test(l))) {
    assert.match(
      line,
      /^SUITESCRIPT_VERIFY_(PROBES_DIR|RESULTS_DIR|SDF_DIR|EXTRA_TAGS|ROLE_ID)=/,
      "the committed .env holds layout keys only",
    );
  }
});

test("every probe tag is the package's or one registered here", () => {
  // The package does not export its tag list, so it is copied here; a tag the
  // package adds later fails this test until it is added below.
  const known = new Set(
    [
      "NApiVersion",
      "NScriptType",
      "NModuleScope",
      "scriptType",
      "writes",
      "param",
      "permission",
      "timeout",
      "see",
      "link",
      "example",
      "returns",
      "since",
      "deprecated",
      ...ownTags,
    ].map((tag) => tag.toLowerCase()),
  );
  for (const file of probeFiles) {
    const block =
      /^\s*\/\*\*([\s\S]*?)\*\//.exec(read(join(probesDir, file)))?.[1] ?? "";
    for (const match of block.matchAll(/^\s*\*\s*@(\w+)/gm)) {
      assert.ok(
        known.has((match[1] ?? "").toLowerCase()),
        `${file}: @${match[1]}`,
      );
    }
  }
});

test("the replaced local verification tooling is gone", () => {
  for (const path of [
    "scripts/verify.ts",
    "scripts/verify",
    "verification/runner",
    "test/verify.test.ts",
  ]) {
    assert.ok(!existsSync(join(root, path)), `${path} should be removed`);
  }
  const pkg = JSON.parse(read(join(root, "package.json")));
  assert.match(pkg.devDependencies["suitescript-verify"], /^\d+\.\d+\.\d+$/);
  assert.equal(pkg.scripts.verify, "suitescript-verify");
  assert.ok(
    !Object.keys(pkg.scripts).some((name) => name.startsWith("verify:")),
    "verify:* scripts point to the package bin now: npm run verify -- <command>",
  );
});

test("agent docs point to the package, not the removed scripts", () => {
  const files = [
    "AGENTS.md",
    "docs/verification/README.md",
    "docs/verification/automation.md",
    ".claude/settings.json",
  ];
  for (const file of files) {
    assert.doesNotMatch(
      read(join(root, file)),
      /verify:(doctor|run|deploy|cleanup|certificate|passkey|env|setup-ci)|scripts\/verify/,
      `${file} still names the removed local tooling`,
    );
  }
});
