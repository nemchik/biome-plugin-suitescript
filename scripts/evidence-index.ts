// The index of the verification results pages, docs/verification/results/README.md: one line per
// page with its title and what cites it, from the pages, src/rules/, src/lib/, src/facts/, the
// rules' data and docs/verification/contradictions.md. `npm run docs` writes it.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { splitRule } from "./rule-file.ts";
import { UNCONFIRMED, VERIFICATIONS } from "./rule-sources.ts";

const root = new URL("../", import.meta.url);
const read = (path: string) =>
  readFileSync(new URL(path, root), "utf8").replace(/\r\n/g, "\n");

const RESULTS = "docs/verification/results/";
const INDEX = `${RESULTS}README.md`;

/** The results pages' slugs. The index is in the same folder and is not one of them. */
export const resultSlugs = (): string[] =>
  readdirSync(new URL(RESULTS, root))
    .filter((file) => file.endsWith(".md") && file !== "README.md")
    .map((file) => file.slice(0, -".md".length))
    .sort();

/**
 * The groups, each with the slugs it takes: a page goes in the first that matches, and the last
 * takes the rest. Only the grouping is decided here: every other word comes from its source.
 */
const GROUPS: [heading: string, slugs: RegExp][] = [
  [
    "Module scope and entry points",
    /^(module-scope|entry-point|compiled-entry|named-factory|unrunnable|client-(recalc|validate))/,
  ],
  [
    "`define`, `require` and module loading",
    /^(amd-|define-|library-load|require-(n-module|single)|umd-|n-plugins|n-types|suitescript-2-1-only|custom-tool)/,
  ],
  [
    "JSDoc tags, script types and SDF",
    /^(apiversion|missing-|nscripttype|sdf-|script-record|spa-|custom-gl)/,
  ],
  [
    "SuiteScript 2.0 and 2.1 engines, and language features",
    /^(engine-|ecmascript|es2015|strict-mode|reserved-word|to-source|rhino|json-parse|global-tostring)/,
  ],
  [
    "`log` and `util` globals, `N/log`",
    /^(globals-|client-globals|client-log|log-)/,
  ],
  [
    "Browser and Node globals on the server, `URL`",
    /^(server-(alert|console|dialog|globals)|url-(constructors|host))/,
  ],
  ["Promises on the server", /^server-promise/],
  ["Dates and locales, `N/format`", /^(date-|format-|server-locale)/],
  ["Errors", /^(error-|suitelet-write-error)/],
  ["`N/crypto`, `N/certificate`", /^(crypto-|certificate-)/],
  ["`N/https`", /^https-/],
  ["`N/query` and SuiteQL", /^(query-|suiteql-(?!type))/],
  ["`N/search`", /^(search-|lookup-fields|suiteql-type|script-note)/],
  [
    "`N/record`",
    /^(record-|client-record|submit-fields|address-subrecord|suitescript-1-methods)/,
  ],
  ["Governance", /^governance-/],
  [
    "`N/ui/serverWidget`, Suitelet and RESTlet responses, `N/redirect`",
    /^(serverwidget|custpage|recordview|suitelet-(?!runasrole)|restlet-|redirect-)/,
  ],
  ["`N/util`", /^util-/],
  ["Type definitions against run time", /^module-(enum|member)/],
  ["Other modules and topics", /^/],
];

const NOTICE = `<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  A line comes from the title of its results page and from what cites the page. To change the
  groups or the text, edit scripts/evidence-index.ts. Then run \`npm run build\`
  and \`npm run docs\` and commit the result.
-->`;

type Citations = Map<string, Set<string>>;

const cite = (citations: Citations, slug: string, id: string) =>
  citations.set(slug, (citations.get(slug) ?? new Set()).add(id));

/** What cites each page: every id whose text names the page's file. */
export function citationsIn(texts: [id: string, text: string][]): Citations {
  const citations: Citations = new Map();
  for (const [id, text] of texts) {
    // A page in another repository is a URL. A comment names a page by its path or its file name.
    const local = text.replace(/https?:\/\/[^\s)]+/g, "");
    for (const [, slug = ""] of local.matchAll(/\b([a-z0-9-]+)\.md\b/g))
      cite(citations, slug, id);
  }
  return citations;
}

/** A page's title: the H1 on its first line, so that a `# ` line in a script is never taken for it. */
export function titleOf(slug: string, text: string): string {
  const title = /^# (.+)/.exec(text)?.[1];
  if (!title)
    throw new Error(`${slug}.md has no title (# ...) on its first line`);
  return title;
}

/** The index as markdown. */
export function renderEvidenceIndex(): string {
  const rules = citationsIn(
    readdirSync(new URL("src/rules/", root)).map((file) => [
      file.replace(/\.\w+$/, ""),
      // Without the data: its own pages are cited from `verifications` below, and a file name in it
      // can be a page of another repository.
      splitRule(file, read(`src/rules/${file}`)).check,
    ]),
  );
  for (const listed of [VERIFICATIONS, UNCONFIRMED])
    for (const [rule, slugs] of Object.entries(listed))
      for (const slug of slugs) cite(rules, slug, rule);
  const contradictions = citationsIn(
    read("docs/verification/contradictions.md")
      .split(/^### (?=C-\d{3}$)/m)
      .slice(1)
      .map((section) => [section.slice(0, "C-000".length), section]),
  );
  const modules = (dir: string, shown: string): [string, string][] =>
    readdirSync(new URL(dir, root))
      .filter((file) => file.endsWith(".ts"))
      .map((file) => [`${shown}${file}`, read(`${dir}${file}`)]);
  const helpers = citationsIn([
    ...modules("src/lib/", ""),
    // With the folder: both may have a module of the same name.
    ...modules("src/facts/", "facts/"),
  ]);
  const line = (slug: string) => {
    const citing = [contradictions, rules, helpers].flatMap((citations) =>
      [...(citations.get(slug) ?? [])].sort(),
    );
    const cited = citing.length > 0 ? ` (${citing.join(", ")})` : "";
    return `- [${slug}](${slug}.md): ${titleOf(slug, read(`${RESULTS}${slug}.md`))}${cited}`;
  };
  const groupOf = (slug: string) =>
    GROUPS.find(([, slugs]) => slugs.test(slug))?.[0];
  const slugs = resultSlugs();
  return [
    NOTICE,
    "",
    "# Verification results",
    "",
    "What has been tested on the platform, one line per results page: its title, then the contradictions, rules and `src/lib` or `src/facts` modules (`.ts`) that cite it. Search it for an `N/` module, a method or a rule, then open the page: a claim is only as wide as its test.",
    "",
    ...GROUPS.flatMap(([heading]) => {
      const lines = slugs.filter((slug) => groupOf(slug) === heading).map(line);
      return lines.length > 0 ? [`## ${heading}`, "", ...lines, ""] : [];
    }),
  ].join("\n");
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  writeFileSync(new URL(INDEX, root), renderEvidenceIndex());
  console.log(`${resultSlugs().length} results pages indexed`);
}
