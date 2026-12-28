// How a rule that is not yet over facts runs, and the memory of the old helpers: about the file,
// which they share with the facts (ADR 0021), and about a node.
import {
  type AnyJsAstNode,
  ast,
  defineRule as biomeDefineRule,
  type JsNodeByKind,
  nodeKinds,
  type Rule,
  type RuleContext,
  type SemanticRuleContext,
} from "@biomejs/runtime/plugin";
import { fact } from "../facts/fact.ts";
import { currentFile, fileOf, ROOTS } from "../facts/rule.ts";
import { fileRoot } from "./ast.ts";

const ROOT_KINDS = nodeKinds(...ROOTS);

/** A rule of any query. */
interface AnyRule {
  query: { kinds: readonly (keyof JsNodeByKind)[] };
  run(node: AnyJsAstNode, context: SemanticRuleContext): void;
}

const written = new WeakMap<object, unknown>();

/**
 * The rule as its file wrote it, for a caller that walks the file and calls `fileOf`.
 * Undefined for a rule over facts (src/facts/rule.ts), which walks nothing.
 */
export const asWritten = (rule: object) =>
  written.get(rule) as AnyRule | undefined;

/**
 * Biome's `defineRule`, for every rule not yet over facts. The rule runs on what it queries, and
 * its query also gets the file's root, which tells where a file starts: Biome visits a file from
 * its root down, and to its end before the next (checked in the source of Biome 2.6.11, and by
 * test/file-memory.test.ts). It also asks for the semantic model, which tells one root from
 * another (`fileOf`), when the rule itself does not.
 */
export function defineRule<N extends AnyJsAstNode, C extends RuleContext>(
  rule: Rule<N, C>,
): Rule<N, C> {
  const { kinds } = rule.query as unknown as {
    kinds: readonly (keyof JsNodeByKind)[];
  };
  const asked = nodeKinds(...kinds);
  const run = rule.run as unknown as AnyRule["run"];
  const defined = biomeDefineRule<AnyJsAstNode, SemanticRuleContext>({
    query: ast(...new Set([...ROOTS, ...kinds]), { semantic: true }),
    run(node, context) {
      const isRoot = ROOT_KINDS.has(node);
      // Biome never gives a root of a kind that ROOTS lacks: the first node below it starts the
      // file then.
      if (isRoot || currentFile()?.path !== context.filePath)
        fileOf(isRoot ? node : fileRoot(node), context);
      if (asked.has(node)) run(node, context);
    },
  });
  written.set(defined, rule);
  return defined as unknown as Rule<N, C>;
}

/**
 * `compute` for the file the rule is on, worked out from its root the first time a rule asks: a
 * fact, for a helper that is given a node. Ask it only about a node of that file.
 */
export function perFile<T>(
  compute: (root: AnyJsAstNode) => T,
): (node: AnyJsAstNode) => T {
  const answer = fact(({ root }) => compute(root));
  return (node) => {
    const file = currentFile();
    // No file in a plugin that defines its rule with neither `defineRule` above nor `rule`.
    return file ? answer(file) : compute(fileRoot(node));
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
