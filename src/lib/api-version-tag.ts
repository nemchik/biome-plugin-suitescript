import type { AnyJsAstNode, TriviaPiece } from "@biomejs/runtime/plugin";
import { declaredServerType } from "./script-side.ts";
import type { SplitFinding } from "./split.ts";
import {
  fileComments,
  findTag,
  impliesScriptType,
  type RepeatedTag,
  repeatedTag,
  rootItems,
} from "./tags.ts";

// `1.0` is a valid value: SDF reads it as SuiteScript 1.0, not INVALID_API_VERSION
// (C-034, verified), and noOldApiVersion reports it.
const VALID = new Set(["1.0", "2.0", "2.x", "2.1"]);

interface EmptyApiVersion extends SplitFinding {
  kind: "empty";
  node: TriviaPiece;
}

interface InvalidApiVersion extends SplitFinding {
  kind: "invalid";
  node: TriviaPiece;
  value: string;
}

interface MissingApiVersion extends SplitFinding {
  kind: "missing";
  node: AnyJsAstNode;
}

interface RepeatedApiVersion extends SplitFinding, RepeatedTag {
  kind: "repeated";
  node: TriviaPiece;
}

/**
 * A problem with a file's `@NApiVersion` tag: requireApiVersion's, or
 * requireValidApiVersion's when unrunnable.
 */
export type ApiVersionFinding =
  EmptyApiVersion | InvalidApiVersion | MissingApiVersion | RepeatedApiVersion;

/**
 * What is wrong with a file's `@NApiVersion` tag. Unrunnable: an empty or invalid
 * value, in any file, libraries included (refused on upload and at script record
 * creation: docs/verification/results/apiversion-invalid-value.md,
 * library-load-tags-and-modules.md, apiversion-tag-in-library-body.md), and a missing
 * tag in a server script with `@NScriptType` (read as SuiteScript 1.0, it throws as it
 * loads: missing-apiversion-tag.md). Not: a missing tag in a client script (not
 * tested), in a file whose `@NScriptType` is empty or invalid, or in a script whose
 * entry points imply a type, and a second tag in the block, which NetSuite ignores or
 * reads in place of the right one. An untagged library has no finding.
 */
export function apiVersionFindings(root: AnyJsAstNode): ApiVersionFinding[] {
  const comments = fileComments(root);
  const tag = findTag(comments, "NApiVersion");
  if (!tag) {
    if (!findTag(comments, "NScriptType") && !impliesScriptType(root)) {
      return [];
    }
    return [
      {
        kind: "missing",
        node: rootItems(root)[0] ?? root,
        unrunnable: !!declaredServerType(root),
      },
    ];
  }
  const found: ApiVersionFinding[] = [];
  if (!tag.value) {
    found.push({ kind: "empty", node: tag.comment, unrunnable: true });
  } else if (!VALID.has(tag.value.toLowerCase())) {
    found.push({
      kind: "invalid",
      node: tag.comment,
      unrunnable: true,
      value: tag.value,
    });
  }
  const repeated = repeatedTag(tag, "NApiVersion", "SDF and NetSuite use");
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
