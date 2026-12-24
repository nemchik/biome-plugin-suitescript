import {
  type AnyJsAstNode,
  ast,
  type JsIdentifierBinding,
  registerDiagnostic,
} from "@biomejs/runtime/plugin";
import { parseDefine } from "../lib/define.ts";
import { defineRule } from "../lib/file.ts";

/** The names a parameter declares: itself, or each name a pattern takes. Default values declare none. */
function* namesIn(
  node: AnyJsAstNode | undefined,
): Generator<JsIdentifierBinding> {
  if (!node || node.kind === "JS_INITIALIZER_CLAUSE") return;
  if (node.kind === "JS_IDENTIFIER_BINDING") yield node;
  else for (const child of node.children()) yield* namesIn(child);
}

// More callback parameters than dependencies: the extra parameters are always
// undefined, which fails when the module uses them. The matching check for
// dependencies without a parameter is noExtraDeps.
//
// Only a parameter the code uses. Biome's noUnusedFunctionParameters, which our
// recommended and strict configs turn on, reports the unused ones, so each gets one
// finding (docs/adr/0018-native-biome-rules-come-first.md). "Used" is Biome's: any
// reference counts, an assignment and a type included. Neither reports an unused
// parameter whose name starts with an underscore, or an unused `x => ...` without
// parentheses: Biome skips both, and an unused parameter breaks nothing.
export const noExtraParams = defineRule({
  query: ast("JS_CALL_EXPRESSION", { semantic: true }),
  run(node, { model }) {
    const def = parseDefine(node);
    if (!def) return;
    for (const extra of def.bindings.slice(def.elements.length)) {
      // One finding per parameter, on the first name of a pattern that is used.
      const used = [...namesIn(extra)].find(
        (name) => model.asBinding(name)?.allReferences().length,
      );
      if (used)
        registerDiagnostic(
          used,
          "error",
          `Excess module identifier '${used.text}'.`,
        );
    }
  },
});
