import type { AnyJsAstNode, TriviaPiece } from "@biomejs/runtime/plugin";
import { classify } from "./classify.ts";
import { typeByName } from "./inference.ts";
import type { ScriptType } from "./script-types.ts";
import type { SplitFinding } from "./split.ts";
import {
  fileComments,
  findTag,
  type RepeatedTag,
  refusedScriptTypeTag,
  repeatedTag,
  rootItems,
} from "./tags.ts";

interface BadScriptType extends SplitFinding {
  kind: "value";
  node: TriviaPiece;
  /** Undefined when the tag has no value. */
  value: string | undefined;
}

interface MissingScriptType extends SplitFinding {
  kind: "missing";
  node: AnyJsAstNode;
  /** Never verified unrunnable: a missing tag is requireScriptType's. */
  unrunnable: false;
  /** The script types the entry points imply; empty when they are mixed. */
  implied: ScriptType[];
}

interface RepeatedScriptType extends SplitFinding, RepeatedTag {
  kind: "repeated";
  node: TriviaPiece;
  /** Never verified unrunnable: a repeated tag is requireScriptType's. */
  unrunnable: false;
}

/**
 * A problem with a file's `@NScriptType` tag: requireScriptType's, or
 * noUnsupportedScriptType's when unrunnable.
 */
export type ScriptTypeFinding =
  BadScriptType | MissingScriptType | RepeatedScriptType;

/**
 * What is wrong with a file's `@NScriptType` tag. Unrunnable: in a 2.1 file, a value
 * NetSuite refuses (refusedScriptTypeTag: empty, unlisted, or a type it does not
 * support in 2.1; docs/verification/results/library-load-tags-and-modules.md,
 * nscripttype-value-case.md). Not: another empty or invalid value (in a 2.0, 2.x or
 * untagged file, `SpaClientScript`, `example`, `testplugin`), a missing tag in a file
 * whose entry points imply a script type, and a second tag in the block. An untagged
 * library has no finding.
 */
export function scriptTypeFindings(root: AnyJsAstNode): ScriptTypeFinding[] {
  const comments = fileComments(root);
  const tag = findTag(comments, "NScriptType");
  if (!tag) {
    const implied = classify(root).impliedTypes;
    if (!implied) return [];
    return [
      {
        implied,
        kind: "missing",
        node: rootItems(root)[0] ?? root,
        unrunnable: false,
      },
    ];
  }
  const found: ScriptTypeFinding[] = [];
  const refused = !!refusedScriptTypeTag(comments);
  if (refused || !tag.value || !typeByName(tag.value)) {
    found.push({
      kind: "value",
      node: tag.comment,
      unrunnable: refused,
      value: tag.value,
    });
  }
  const repeated = repeatedTag(tag, "NScriptType", "SDF uses");
  if (repeated) {
    found.push({
      kind: "repeated",
      node: repeated.comment,
      unrunnable: false,
      ...repeated,
    });
  }
  return found;
}
