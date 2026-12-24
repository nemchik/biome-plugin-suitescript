// What a rule remembers about the file it is on, so that a question about the whole file is
// answered once and not once per node.
import {
  type AnyJsAstNode,
  defineRule as biomeDefineRule,
  type JsNodeByKind,
  nodeKinds,
  type Rule,
  type RuleContext,
} from "@biomejs/runtime/plugin";
import { fileRoot } from "./ast.ts";

/** Every kind of root Biome gives a file, or a script inside one (`.vue`, `.svelte`). */
const ROOTS = [
  "JS_EXPRESSION_SNIPPET",
  "JS_EXPRESSION_TEMPLATE_ROOT",
  "JS_MODULE",
  "JS_SCRIPT",
  "JS_SVELTE_DECLARATION_ROOT",
  "JS_SVELTE_EACH_BINDING_ROOT",
  "JS_SVELTE_LEGACY_CONST_ROOT",
  "JS_SVELTE_SNIPPET_ROOT",
  "JS_VUE_GENERIC_ROOT",
  "JS_VUE_SLOT_PROPS_ROOT",
  "JSX_SINGLE_TAG_ROOT",
  "TS_DECLARATION_MODULE",
] as const satisfies readonly (keyof JsNodeByKind)[];
const ROOT_KINDS = nodeKinds(...ROOTS);

/**
 * The file the rule is on and what was worked out about it. Undefined when no root was seen,
 * so nothing says when a file starts and nothing is remembered.
 *
 * A rule loaded from its own file has its own copy. The rules of a config's bundle share one
 * (ADR 0020): each rule's visit to the root starts it again, for the same file.
 */
let current: { path: string; answers: Map<unknown, unknown> } | undefined;

/**
 * Biome's `defineRule`, for a rule that uses `perFile`: every rule of this package. The rule
 * runs on what it queries, and its query also gets the file's root, which tells where a file
 * starts. Nothing else does: Biome gives a new object for the same node or model on each
 * call, and lints many files, or one file again after an edit, with one copy of the rule. It
 * visits a file from its root down, and a file to its end before the next (checked in the
 * source of Biome 2.6.11, and by test/file-memory.test.ts).
 */
export function defineRule<N extends AnyJsAstNode, C extends RuleContext>(
  rule: Rule<N, C>,
): Rule<N, C> {
  const { kinds } = rule.query as unknown as {
    kinds: readonly (keyof JsNodeByKind)[];
  };
  const asked = nodeKinds(...kinds);
  return biomeDefineRule<N, C>({
    query: Object.assign({}, rule.query, {
      kinds: [...new Set([...ROOTS, ...kinds])],
    }),
    run(node, context) {
      const path = context.filePath;
      if (ROOT_KINDS.has(node)) {
        current = { answers: new Map(), path };
        if (!asked.has(node)) return;
      } else if (current?.path !== path) current = undefined;
      rule.run(node, context);
    },
  });
}

/**
 * `compute` for the file around a node, worked out from its root the first time a rule asks
 * and remembered until the rule's next file.
 */
export function perFile<T>(
  compute: (root: AnyJsAstNode) => T,
): (node: AnyJsAstNode) => T {
  return (node) => {
    if (!current) return compute(fileRoot(node));
    const { answers } = current;
    if (!answers.has(compute)) answers.set(compute, compute(fileRoot(node)));
    return answers.get(compute) as T;
  };
}
