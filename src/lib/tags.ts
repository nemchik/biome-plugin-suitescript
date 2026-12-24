// Reads the SuiteScript JSDoc tags (`@NApiVersion`, `@NScriptType`, ...) from a
// file's comments, through the trivia API Biome 2.6.9 gave JS plugins.
import type {
  AnyJsAstNode,
  JsAstElement,
  JsAstToken,
  TriviaPiece,
} from "@biomejs/runtime/plugin";
import { perFile } from "./file.ts";
import { netSuiteRefusesScriptType } from "./script-types.ts";

/** The kinds a rule queries to run once per file, on its root. */
export const FILE_ROOTS = ["JS_MODULE", "JS_SCRIPT"] as const;

export interface Tag {
  /** The tag name as written, without the `@` (`NApiVersion`, or `NAPIVersion`). */
  name: string;
  /** The first word after the tag on the same line; undefined when there is none. */
  value: string | undefined;
  /** The block comment the tag is in, to report on. */
  comment: TriviaPiece;
}

/** Whether an element is a token (a leaf), not a node. */
export const isToken = (
  element: JsAstElement | undefined,
): element is JsAstToken =>
  !!element &&
  typeof (element as { children?: unknown }).children !== "function";

/** What starts a comment in JavaScript, also one of the two HTML forms a script may have. */
const COMMENT_STARTS = ["//", "/*", "<!--", "-->"];

/** Whether `text` may have a comment in it. A string can hold what starts one too. */
const mayHoldComment = (text: string): boolean =>
  COMMENT_STARTS.some((start) => text.includes(start));

/** Every comment below `node`, in source order, those before and after it on its line included. */
export function commentsIn(node: AnyJsAstNode): TriviaPiece[] {
  const comments: TriviaPiece[] = [];
  // Only the text of what stands in a list (statements, arguments) says whether to go into it:
  // each `+` and each call of a long chain has the text of all before it.
  const left: { element: JsAstElement; inList: boolean }[] = [
    { element: node, inList: false },
  ];
  for (let entry = left.pop(); entry; entry = left.pop()) {
    const next = entry.element;
    if (isToken(next)) {
      comments.push(...next.leadingComments(), ...next.trailingComments());
    } else if (!entry.inList || mayHoldComment(next.text)) {
      const inList = next.kind.endsWith("_LIST");
      for (const element of next.childrenWithTokens().toReversed())
        left.push({ element, inList });
    } else {
      // Its text leaves out what stands before its first token and after its last.
      comments.push(
        ...next.leadingTrivia().filter((piece) => piece.isComment()),
        ...next.trailingTrivia().filter((piece) => piece.isComment()),
      );
    }
  }
  return comments;
}

/** Every comment in the file around a node, end-of-file comments included. */
export const fileComments = perFile(commentsIn);

/**
 * The 1-based line of the first node below `root` that `matches`, in source order. The
 * plugin API gives a node no position, so the line breaks in the source before it are
 * counted.
 */
export function firstLine(
  root: AnyJsAstNode,
  matches: (node: AnyJsAstNode) => boolean,
): number {
  let line = 1;
  const count = (pieces: readonly { text: string }[]) => {
    for (const { text } of pieces) line += text.split(/\r\n?|\n/).length - 1;
  };
  const left: JsAstElement[] = [root];
  for (let next = left.pop(); next; next = left.pop()) {
    if (isToken(next)) {
      count([...next.leadingTrivia(), next, ...next.trailingTrivia()]);
    } else if (matches(next)) {
      count(next.leadingTrivia());
      break;
    } else {
      for (const child of next.childrenWithTokens().toReversed())
        left.push(child);
    }
  }
  return line;
}

/** `text` with what a regular expression reads specially escaped. */
export const escapeRegExp = (text: string) =>
  text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Whether a comment is a JSDoc block: it opens with slash and two stars, and is not empty. */
const isJsDoc = (text: string): boolean =>
  text.startsWith("/**") && text !== "/**/";

/**
 * The first `@<name>` tag in a JSDoc block, the name matched without regard
 * to case: NetSuite reads `@NAPIVersion` and `@nscripttype` as the tags they
 * spell (docs/verification/results/sdf-validate-tags.md), and Oracle's own custom
 * record action template writes `@NAPIVersion`. The value's case is left to each rule.
 * Only JSDoc blocks (slash and two stars) are read, as NetSuite does: it ignores a tag in a
 * plain block comment, a line comment or a string
 * (docs/verification/results/apiversion-tag-in-library-body.md), so such a tag
 * counts as missing.
 */
export function findTag(
  comments: readonly TriviaPiece[],
  name: string,
): Tag | undefined {
  for (const comment of comments) {
    if (!isJsDoc(comment.text)) continue;
    const tag = allTags(comment, name)[0];
    if (tag) return tag;
  }
  return undefined;
}

/** Every `@<name>` tag in one block comment, in order, matched as `findTag` does. */
export function allTags(comment: TriviaPiece, name: string): Tag[] {
  const pattern = new RegExp(
    `@(${escapeRegExp(name)})(?![\\w-])(?:[ \\t]+([^\\s*]\\S*))?`,
    "gi",
  );
  return [...comment.text.slice(2, -2).matchAll(pattern)].map((match) => ({
    comment,
    name: match[1] ?? name,
    value: match[2],
  }));
}

/** A second `@<name>` in one JSDoc block, as `repeatedTag` finds it. */
export interface RepeatedTag {
  /** The block comment, to report on. */
  comment: TriviaPiece;
  severity: "error" | "warning";
  message: string;
}

/**
 * A second `@<name>` in the block that holds `tag` (the first one), since SDF reads
 * only the first, even one mid-sentence in a description
 * (docs/verification/results/nscripttype-value-case.md,
 * docs/verification/results/script-record-api-version.md): `error` when a value
 * differs from the first, `warn` when every one repeats it. Values compare without
 * regard to case. `name` is the tag's canonical spelling and `readers` names who
 * uses the first one, for the message.
 */
export function repeatedTag(
  tag: Tag,
  name: string,
  readers: string,
): RepeatedTag | undefined {
  const values = allTags(tag.comment, name).map((t) => t.value);
  if (values.length < 2) return undefined;
  const first = tag.value?.toLowerCase();
  const same = values.every((v) => v?.toLowerCase() === first);
  return {
    comment: tag.comment,
    message: `This JSDoc block has ${values.length} @${name} tags; ${readers} the first one ('${tag.value ?? ""}'), so keep only that one${same ? "" : " or move the right value first"}.`,
    severity: same ? "warning" : "error",
  };
}

/** The top-level statements of a file root. */
export function rootItems(root: AnyJsAstNode): readonly AnyJsAstNode[] {
  return (
    root
      .children()
      .find(
        (c) =>
          c.kind === "JS_MODULE_ITEM_LIST" || c.kind === "JS_STATEMENT_LIST",
      )
      ?.children() ?? []
  );
}

/**
 * The `@NApiVersion` tag when it says 2.0 or 2.x (`2.X` counts as `2.x`): a file
 * NetSuite validates with SuiteScript 2.0 rules on upload.
 */
export function suiteScript20Tag(
  comments: readonly TriviaPiece[],
): Tag | undefined {
  const tag = findTag(comments, "NApiVersion");
  const value = tag?.value?.toLowerCase();
  return value === "2.0" || value === "2.x" ? tag : undefined;
}

/**
 * The `@NScriptType` tag of a 2.1 file when NetSuite refuses its value on every path
 * (netSuiteRefusesScriptType): the unrunnable side of scriptTypeFindings
 * (src/lib/script-type-tag.ts). Only 2.1 files were tested.
 */
export function refusedScriptTypeTag(comments: TriviaPiece[]): Tag | undefined {
  const tag = findTag(comments, "NScriptType");
  return tag && isTagged21(comments) && netSuiteRefusesScriptType(tag.value)
    ? tag
    : undefined;
}

/** Whether the file's `@NApiVersion` is `2.1`, the version the `minimal` checks were verified for. */
export function isTagged21(comments: TriviaPiece[]): boolean {
  return findTag(comments, "NApiVersion")?.value === "2.1";
}
