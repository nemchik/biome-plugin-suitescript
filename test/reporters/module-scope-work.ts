// Reports how many syntax nodes src/lib/module-scope.ts reads for each define() call, for
// test/module-scope-work.test.ts.
import {
  type AnyJsAstNode,
  ast,
  defineRule,
  registerDiagnostic,
} from "@biomejs/runtime/plugin";
import {
  moduleScopeApiFindings,
  moduleScopeCalls,
} from "../../src/lib/module-scope.ts";

/** `node`, with every node read from it, and from those, added to `work`. */
function counted(node: AnyJsAstNode, work: { nodes: number }): AnyJsAstNode {
  const wrap = (value: unknown): unknown => {
    if (Array.isArray(value)) return value.map(wrap);
    if (typeof (value as AnyJsAstNode | undefined)?.children !== "function")
      return value;
    work.nodes++;
    return counted(value as AnyJsAstNode, work);
  };
  return new Proxy(node, {
    get(target, key) {
      const value = Reflect.get(target, key, target);
      return typeof value === "function"
        ? (...args: unknown[]) => wrap(value.apply(target, args))
        : wrap(value);
    },
  });
}

export const moduleScopeWork = defineRule({
  query: ast("JS_CALL_EXPRESSION"),
  run(node) {
    if (node.callee?.text !== "define") return;
    for (const [name, read] of Object.entries({
      moduleScopeApiFindings,
      moduleScopeCalls,
    })) {
      const work = { nodes: 0 };
      const found = read(counted(node, work)).length;
      registerDiagnostic(
        node,
        "information",
        `${name} found ${found}, read ${work.nodes} nodes`,
      );
    }
  },
});
