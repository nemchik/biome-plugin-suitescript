// What a rule remembers about the file it is on, so that a question about the whole file is
// answered once and not once per node, and what the rules of a bundle remember about a node.
import {
  type AnyJsAstNode,
  defineRule as biomeDefineRule,
  type JsNodeByKind,
  nodeKinds,
  type Rule,
  type RuleContext,
  type SemanticRuleContext,
} from "@biomejs/runtime/plugin";
import { fileRoot } from "./ast.ts";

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
const ROOT_KINDS = nodeKinds(...ROOTS);

/**
 * The file the rule is on and what was worked out about it. Undefined when no root was seen,
 * so nothing says when a file starts and nothing is remembered.
 *
 * A rule loaded from its own file has its own copy. The rules of a config's bundle share one,
 * so one rule's answer serves them all (ADR 0020, src/lib/walk.ts).
 */
let current: { path: string; answers: Map<unknown, unknown> } | undefined;

/** Forgets the last file: the rule is at the root of the next one. */
export function startFile(path: string): void {
  current = { answers: new Map(), path };
}

/** A rule of any query. */
interface AnyRule {
  query: { kinds: readonly (keyof JsNodeByKind)[] };
  run(node: AnyJsAstNode, context: SemanticRuleContext): void;
}

const written = new WeakMap<object, unknown>();

/** The rule as its file wrote it, for a caller that walks the file and calls `startFile`. */
export const asWritten = (rule: object) => written.get(rule) as AnyRule;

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
  const defined = biomeDefineRule<N, C>({
    query: Object.assign({}, rule.query, {
      kinds: [...new Set([...ROOTS, ...kinds])],
    }),
    run(node, context) {
      const path = context.filePath;
      if (ROOT_KINDS.has(node)) {
        startFile(path);
        if (!asked.has(node)) return;
      } else if (current?.path !== path) current = undefined;
      rule.run(node, context);
    },
  });
  written.set(defined, rule);
  return defined;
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

/**
 * `compute` for a node, remembered until a rule asks about another one: the rules of a
 * bundle get the same node object one after the other (src/lib/walk.ts), and several ask the
 * same about it. Only the node is compared, so the other arguments must follow from it.
 */
export function perNode<N extends object, A extends unknown[], T>(
  compute: (node: N, ...rest: A) => T,
): (node: N, ...rest: A) => T {
  let last: N | undefined;
  let answer: T;
  return (node, ...rest) => {
    if (node !== last) {
      answer = compute(node, ...rest);
      last = node;
    }
    return answer;
  };
}
