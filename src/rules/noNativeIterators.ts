import { ast, defineRule, registerDiagnostic } from "@biomejs/runtime/plugin";

// Oracle's SAFE guide: "`function*` generators and `Symbol.iterator` usage passes
// Jest/Node.js but fails in GraalJS; use standard array methods instead." Its own
// samples use `for...of`, so that is not flagged. Generator methods (`*foo() {}`)
// are generators too. The failure claim is false: generators, generator methods,
// `for...of` over them and custom `[Symbol.iterator]` all work in a 2.1 server
// module (docs/verification/results/amd-module-loading.md).
// ADR 0013: `warn`, the code works; the guide's advice stands as a recommendation.
export const noNativeIterators = defineRule({
  query: ast(
    "JS_FUNCTION_DECLARATION",
    "JS_FUNCTION_EXPRESSION",
    "JS_METHOD_OBJECT_MEMBER",
    "JS_METHOD_CLASS_MEMBER",
    "JS_STATIC_MEMBER_EXPRESSION",
  ),
  run(node) {
    if (node.kind === "JS_STATIC_MEMBER_EXPRESSION") {
      if (node.text === "Symbol.iterator") {
        registerDiagnostic(node, "warning", "Avoid Symbol.iterator.");
      }
    } else if (node.starToken) {
      registerDiagnostic(node, "warning", "Avoid generator functions.");
    }
  },
});
