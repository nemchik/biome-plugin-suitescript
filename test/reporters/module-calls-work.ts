// Reports how much source text src/lib/module-calls.ts reads to resolve the receiver of
// each member read, for test/module-scope-work.test.ts.
import {
  type AnyJsAstNode,
  ast,
  defineRule,
  registerDiagnostic,
  type SemanticModel,
} from "@biomejs/runtime/plugin";
import { moduleOfReceiver } from "../../src/lib/module-calls.ts";

const isNode = (value: unknown): value is AnyJsAstNode =>
  typeof (value as AnyJsAstNode | undefined)?.children === "function";

/** Biome's own node behind each counted one: the semantic model takes no other. */
const own = new WeakMap<object, AnyJsAstNode>();

/** `value`, with the length of every text read from a node of it added to `work`. */
function counted<T>(value: T, work: { characters: number }): T {
  if (Array.isArray(value)) {
    const items: unknown[] = value;
    return items.map((v) => counted(v, work)) as T;
  }
  if (!isNode(value)) return value;
  const proxy = new Proxy(value, {
    get(target, key) {
      const read = Reflect.get(target, key, target);
      if (key === "text") work.characters += String(read).length;
      return typeof read === "function"
        ? (...args: unknown[]) => counted(read.apply(target, args), work)
        : counted(read, work);
    },
  });
  own.set(proxy, value);
  return proxy;
}

export const moduleOfReceiverWork = defineRule({
  query: ast("JS_STATIC_MEMBER_EXPRESSION", { semantic: true }),
  run(node, { model }) {
    const [receiver] = node.children();
    if (!receiver) return;
    const work = { characters: 0 };
    const countedModel = {
      binding(reference: AnyJsAstNode) {
        const node = own.get(reference) ?? reference;
        const found = model.binding(node as never);
        return found && { syntax: () => counted(found.syntax(), work) };
      },
    } as unknown as SemanticModel;
    const module = moduleOfReceiver(counted(receiver, work), countedModel);
    registerDiagnostic(
      node,
      "information",
      `${receiver.text} is ${module}, read ${work.characters} characters`,
    );
  },
});
