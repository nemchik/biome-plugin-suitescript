// Runs all the rules of a config's bundle in one walk of the file (ADR 0020). Biome walks the
// file again for every rule it loads.
//
// In a bundle, scripts/bundle.ts gives the other modules this one in place of Biome's
// runtime, so that a rule's findings can wait until Biome calls that rule.
import {
  type AnyJsAstNode,
  ast,
  defineRule as biomeDefineRule,
  registerDiagnostic as biomeRegisterDiagnostic,
  type JsNodeByKind,
  nodeKinds,
  type Rule,
  type RuleContext,
  type SemanticRuleContext,
} from "@biomejs/runtime/plugin";
import { asWritten, ROOTS, startFile } from "./file.ts";

// The rest of the runtime that the rules use. The build fails when one is missing.
export {
  ast,
  createMutation,
  defineRule,
  factory,
  nodeKinds,
  tokenKinds,
} from "@biomejs/runtime/plugin";

/** What a rule in a bundle reports with. During the shared walk it keeps the finding. */
export let registerDiagnostic = biomeRegisterDiagnostic;

/** What one rule found on one root, and the first error it threw there. */
interface Found {
  error?: unknown;
  findings: Parameters<typeof registerDiagnostic>[];
}

/**
 * All that a rule's findings on a root depend on. Biome gives a new object for the same root
 * on each call, so this tells one root from another. Biome's own answer (`isIn`) is not
 * enough: it documents that a model takes only its own nodes, not that it refuses others.
 */
const textOf = (root: AnyJsAstNode, context: RuleContext): string =>
  [
    context.filePath,
    JSON.stringify(context.sourceType),
    root.kind,
    // A node's text leaves out the comments and spaces around it.
    ...[
      root.leadingTrivia(),
      root.childrenWithTokens().at(-1)?.leadingTrivia() ?? [],
      root.trailingTrivia(),
    ].map((trivia) => trivia.map(({ text }) => text).join("")),
    root.text,
  ].join("\0");

/** Whether Biome says that `root` is in the source `context` is about: it refuses a fix from another. */
const isIn = (root: AnyJsAstNode, { model }: SemanticRuleContext): boolean => {
  try {
    model.scope(root);
    return true;
  } catch {
    return false;
  }
};

/** The last root walked, and what is left to report of what each rule found there. */
interface Walked {
  found: (Found | undefined)[];
  root: AnyJsAstNode;
  text: string;
}

/**
 * What a bundle exports for `rules`: the shared walk, which runs every rule on the file and
 * reports nothing, then for each rule one that reports what the walk found for it.
 *
 * Biome calls a plugin's exports in the order of their names, all of them for one root before
 * the next root. It does not promise that, so no finding depends on it: a rule called for any
 * other root than the last one walked, or again for that one, walks the root itself, for that
 * rule alone.
 */
export function together(
  rules: readonly object[],
): Rule<AnyJsAstNode, SemanticRuleContext>[] {
  const written = rules.map(asWritten);
  const byKind = new Map<string, number[]>();
  for (const [i, { query }] of written.entries()) {
    for (const kind of query.kinds) {
      byKind.set(kind, [...(byKind.get(kind) ?? []), i]);
    }
  }
  const all = nodeKinds(...(byKind.keys() as Iterable<keyof JsNodeByKind>));
  const query = ast(...ROOTS, { semantic: true });
  let walked: Walked | undefined;

  const walk = biomeDefineRule<AnyJsAstNode, SemanticRuleContext>({
    query,
    run(root, context) {
      const found: Found[] = rules.map(() => ({ findings: [] }));
      let current: Found;
      registerDiagnostic = (...finding) => {
        current.findings.push(finding);
      };
      startFile(context.filePath);
      for (const node of [root, ...root.descendants(all)]) {
        for (const i of byKind.get(node.kind) ?? []) {
          current = found[i] as Found;
          try {
            written[i]?.run(node, context);
          } catch (error) {
            current.error ??= error;
          }
        }
      }
      // Never reached when a rule nests too many calls: Biome then ends the whole call, and no
      // `catch` or `finally` sees that. So each rule walks this root itself.
      walked = { found, root, text: textOf(root, context) };
    },
  });

  const report = written.map(({ query: { kinds }, run }, i) => {
    const own = nodeKinds(...kinds);
    return biomeDefineRule<AnyJsAstNode, SemanticRuleContext>({
      query,
      run(root, context) {
        registerDiagnostic = biomeRegisterDiagnostic;
        let error: unknown;
        const kept =
          walked &&
          isIn(walked.root, context) &&
          walked.text === textOf(root, context)
            ? walked.found[i]
            : undefined;
        if (walked && kept) {
          // Once only: Biome refuses to take the same code fix again.
          delete walked.found[i];
          for (const finding of kept.findings) registerDiagnostic(...finding);
          error = kept.error;
        } else {
          startFile(context.filePath);
          const nodes = root.descendants(own);
          for (const node of own.has(root) ? [root, ...nodes] : nodes) {
            try {
              run(node, context);
            } catch (thrown) {
              error ??= thrown;
            }
          }
        }
        if (error) throw error;
      },
    });
  });
  return [walk, ...report];
}
