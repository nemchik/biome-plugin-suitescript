import {
  type AnyJsAstNode,
  ast,
  defineRule,
  registerDiagnostic,
} from "@biomejs/runtime/plugin";
import { functionName } from "../lib/ast.ts";
import { classify } from "../lib/classify.ts";
import { ALL_ENTRY_POINTS, GENERIC_ENTRY_POINTS } from "../lib/inference.ts";
import { functionsOutsideDefineCopies } from "../lib/module-functions.ts";
import { CLIENT_VALIDATORS } from "../lib/script-types.ts";
import { fileComments } from "../lib/tags.ts";

/** The entry point `fn` is, when its body holds only comments. */
function commentOnlyEntryPoint(fn: AnyJsAstNode): string | undefined {
  const name = functionName(fn);
  if (!name || !ALL_ENTRY_POINTS.has(name) || GENERIC_ENTRY_POINTS.has(name))
    return undefined;
  if (CLIENT_VALIDATORS.includes(name)) return undefined;
  const body = fn.children().find((c) => c.kind === "JS_FUNCTION_BODY");
  const empty = body?.children().every((c) => c.children().length === 0);
  if (!body || !empty || fileComments(body).length === 0) return undefined;
  const file = classify(fn);
  return file.side && file.mayBeEntryPoint(name) ? name : undefined;
}

// Tier 3, Oracle help, script architecture (subsect_0804042112): "Do not deploy scripts
// with blank entry functions. They still load and may affect performance without doing
// any work." Only modules whose script type
// is inferred are checked, so libraries with an empty `get` or `run` are ignored.
// A function the module does not return (a template stub left out of the returned
// object) is not an entry point and is skipped.
//
// Only a body that holds nothing but comments is reported. One with no comment is
// Biome's noEmptyBlockStatements', which skips a block when any token of it, braces
// included, has a comment (checked with Biome 2.6.11), so the same test here keeps the
// two apart. saveRecord and the validate* functions are requireClientValidateReturn's:
// with an empty body they return no value.
export const noCommentOnlyEntryPoints = defineRule({
  query: ast("JS_MODULE", "JS_SCRIPT"),
  run(root) {
    for (const node of functionsOutsideDefineCopies(root)) {
      const name = commentOnlyEntryPoint(node);
      if (!name) continue;
      registerDiagnostic(
        node,
        "warning",
        `Entry point '${name}' is empty: it holds only comments.`,
      );
    }
  },
});
