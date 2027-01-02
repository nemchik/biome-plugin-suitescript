// How a rule over facts runs: the only module of src/facts/ that knows how Biome calls a plugin
// (ADR 0021).
import {
  type AnyJsAstNode,
  ast,
  defineRule,
  type JsNodeByKind,
  nodeKinds,
  type Rule,
  registerDiagnostic,
  type SemanticRuleContext,
} from "@biomejs/runtime/plugin";
import type { File } from "./fact.ts";

/** Every kind of root Biome gives a file, or a script inside one (`.vue`, `.svelte`). */
const KNOWN_ROOTS = [
  "JS_EXPRESSION_SNIPPET",
  "JS_EXPRESSION_TEMPLATE_ROOT",
  "JS_MODULE",
  "JS_SCRIPT",
  "JS_SVELTE_AWAIT_BINDING_ROOT",
  "JS_SVELTE_DECLARATION_ROOT",
  "JS_SVELTE_EACH_BINDING_ROOT",
  "JS_SVELTE_LEGACY_CONST_ROOT",
  "JS_SVELTE_SNIPPET_ROOT",
  "JS_VUE_GENERIC_ROOT",
  "JS_VUE_SLOT_PROPS_ROOT",
  "JSX_SINGLE_TAG_ROOT",
  "TS_DECLARATION_MODULE",
] as (keyof JsNodeByKind)[];

/** The ones the running Biome has: it refuses a kind it does not know (2.6.12 added one). */
export const ROOTS = KNOWN_ROOTS.filter((kind) => {
  try {
    return nodeKinds(kind);
  } catch {
    return false;
  }
});

/**
 * Whether `root` is the root `context` is about. Biome gives a new object for the same root on
 * each call, but its model refuses a node of any other root. Two roots of one file with the same
 * short text can count as one, and the rules find the same on both. Biome documents only that
 * a node must be the model's own: that it refuses others was read in its source (2.6.10 to
 * 2.6.12), and test/shared-walk.test.ts fails when it stops.
 */
export const isIn = (
  root: AnyJsAstNode,
  { model }: SemanticRuleContext,
): boolean => {
  try {
    model.scope(root);
    return true;
  } catch {
    return false;
  }
};

/** Reports on a node, token or comment, as Biome's `registerDiagnostic` does, code fix included. */
export type Report = typeof registerDiagnostic;

/** A rule: it reads facts about a file and reports. */
export type Check = (file: File, report: Report) => void;

/** The file a rule last started on: what the facts keep their answers by. */
let current: File | undefined;

/**
 * The file the rules are on now, for an old helper, which is given a node and no file
 * (`perFile` of src/lib/file.ts). Undefined until a rule starts on one with `fileOf`.
 */
export const currentFile = (): File | undefined => current;

/**
 * The file `root` is of, which is then the current one. It is the last one again when Biome is
 * still on the same root, so that the rules of a bundle, old ones too, share its facts. Its
 * nodes and its model stay valid for that root, and it holds nothing else from the call.
 */
export function fileOf(root: AnyJsAstNode, context: SemanticRuleContext): File {
  const { filePath: path, model } = context;
  if (current?.path !== path || !isIn(current.root, context)) {
    const isProgram = root.kind === "JS_MODULE" || root.kind === "JS_SCRIPT";
    current = { isProgram, model, path, root };
  }
  return current;
}

/**
 * Defines a rule over facts. Export it under the rule's name, as Biome's `defineRule`:
 *
 * - `check` runs once for each file, and for each script of a file that holds several. It also
 *   runs on a `.d.ts` file and on each expression of a template: see `File.isProgram`.
 * - No fact it reads is about another file, or an earlier text of this one.
 * - When it throws, Biome reports that with the rule's name. What it reported before stays,
 *   and so does all that other rules report.
 */
export const rule = (check: Check): Rule<AnyJsAstNode, SemanticRuleContext> =>
  defineRule({
    query: ast(...ROOTS, { semantic: true }),
    run: (root, context) => check(fileOf(root, context), registerDiagnostic),
  });
