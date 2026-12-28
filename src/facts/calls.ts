// The calls of a file.
import type { JsCallExpression } from "@biomejs/runtime/plugin";
import { calledMember } from "../lib/ast.ts";
import { fact } from "./fact.ts";
import { nodes } from "./nodes.ts";

export interface Call {
  readonly node: JsCallExpression;
  /** The member it calls: `load` in `record.load()`. Undefined for any other callee. */
  readonly member: string | undefined;
}

/** Every call, in source order. */
export const calls = fact((file): readonly Call[] =>
  nodes(file, "JS_CALL_EXPRESSION").map((node) => ({
    member: calledMember(node),
    node,
  })),
);
