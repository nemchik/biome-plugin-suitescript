import {
  type AnyJsAstNode,
  ast,
  registerDiagnostic,
  type SemanticModel,
} from "@biomejs/runtime/plugin";
import { commentsIn } from "../facts/comments.ts";
import { entryPointsOf } from "../lib/entry-point-lookup.ts";
import { defineRule } from "../lib/file.ts";
import { ALL_ENTRY_POINTS, GENERIC_ENTRY_POINTS } from "../lib/inference.ts";
import { functionsOutsideDefineCopies } from "../lib/module-functions.ts";
import { CLIENT_VALIDATORS } from "../lib/script-types.ts";

/** The entry point `fn` is, when its body holds only comments. */
function commentOnlyEntryPoint(
  fn: AnyJsAstNode,
  model: SemanticModel,
): string | undefined {
  const body = fn.children().find((c) => c.kind === "JS_FUNCTION_BODY");
  const empty = body?.children().every((c) => c.children().length === 0);
  if (!body || !empty || commentsIn(body).length === 0) return undefined;
  const names = entryPointsOf(
    fn,
    model,
    (name) => ALL_ENTRY_POINTS.has(name) && !GENERIC_ENTRY_POINTS.has(name),
    (name, file) => file.mayBeEntryPoint(name),
  )
    .filter(({ file }) => file.side)
    .map(({ name }) => name);
  return names.some((name) => CLIENT_VALIDATORS.includes(name))
    ? undefined
    : names[0];
}

// Tier 3, Oracle help, script architecture (subsect_0804042112): "Do not deploy scripts
// with blank entry functions. They still load and may affect performance without doing
// any work." Only modules whose script type
// is inferred are checked, so libraries with an empty `get` or `run` are ignored.
// A function the module does not return (a template stub left out of the returned
// object) is not an entry point and is skipped, and one returned, exported or set on `exports`
// under an entry point's name is one whatever its own name is (`entryPointsOf`). That
// NetSuite reads `exports` is unverified for client scripts.
//
// Only a body that holds nothing but comments is reported. One with no comment is
// Biome's noEmptyBlockStatements', which skips a block when any token of it, braces
// included, has a comment (checked with Biome 2.6.11), so the same test here keeps the
// two apart. saveRecord and the validate* functions are requireClientValidateReturn's:
// with an empty body they return no value.
export const noCommentOnlyEntryPoints = defineRule({
  query: ast("JS_MODULE", "JS_SCRIPT", { semantic: true }),
  run(root, { model }) {
    for (const node of functionsOutsideDefineCopies(root)) {
      const name = commentOnlyEntryPoint(node, model);
      if (!name) continue;
      registerDiagnostic(
        node,
        "warning",
        `Entry point '${name}' is empty: it holds only comments.`,
      );
    }
  },
});
