// Reads the SuiteScript JSDoc tags (`@NApiVersion`, `@NScriptType`, ...) from a
// file's comments, through the trivia API Biome 2.6.9 gave JS plugins.
import type {
  AnyJsAstNode,
  JsAstElement,
  JsAstToken,
  TriviaPiece,
} from "@biomejs/runtime/plugin";
import { esExportNames, importsNetSuite } from "./biome-modules.ts";
import { parseDefine } from "./define.ts";
import { amdReturnedNames } from "./entry-points.ts";
import { type Inferred, inferScriptType } from "./inference.ts";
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

/** Every comment in the file below `root`, in source order, end-of-file comments included. */
export function fileComments(root: AnyJsAstNode): TriviaPiece[] {
  const comments: TriviaPiece[] = [];
  const visit = (element: JsAstElement) => {
    if (isToken(element)) {
      comments.push(
        ...element.leadingComments(),
        ...element.trailingComments(),
      );
      return;
    }
    for (const child of element.childrenWithTokens()) visit(child);
  };
  visit(root);
  return comments;
}

const escapeRegExp = (text: string) =>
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
 * The script types the file's entry points imply: a top-level `define()` or an
 * ES module importing `N/` modules that returns or exports a distinctive entry
 * point. Empty when the entry points are mixed; undefined when nothing implies a
 * script (libraries, and callbacks that can't be analysed statically).
 */
export function impliedScriptTypes(
  root: AnyJsAstNode,
): Inferred["types"] | undefined {
  if (root.kind === "JS_MODULE" && importsNetSuite(root)) {
    const inferred = inferScriptType(esExportNames(root));
    if (inferred) return inferred.types;
  }
  for (const item of rootItems(root)) {
    if (item.kind !== "JS_EXPRESSION_STATEMENT") continue;
    const call = item.children()[0];
    if (call?.kind !== "JS_CALL_EXPRESSION") continue;
    const def = parseDefine(call);
    const names = def && amdReturnedNames(def);
    const inferred = names && inferScriptType(names);
    if (inferred) return inferred.types;
  }
  return undefined;
}

/** Whether the file's entry points imply a script type (see `impliedScriptTypes`). */
export function impliesScriptType(root: AnyJsAstNode): boolean {
  return impliedScriptTypes(root) !== undefined;
}

/**
 * Whether the file is a library module: it has no `@NScriptType` tag and its
 * entry points imply no script type (the files requireScriptType leaves alone).
 * A library's own `@NApiVersion` does not choose its engine; the entry script
 * that loads it does (docs/verification/results/apiversion-tag-in-library-body.md).
 */
export function isLibraryModule(
  root: AnyJsAstNode,
  comments: readonly TriviaPiece[],
): boolean {
  return !findTag(comments, "NScriptType") && !impliesScriptType(root);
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
