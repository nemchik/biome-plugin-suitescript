// The calls of a file.
import type { JsCallExpression } from "@biomejs/runtime/plugin";
import { withoutPromise } from "../lib/ast.ts";
import { fact } from "./fact.ts";
import { nodes } from "./nodes.ts";

export interface Call {
  readonly node: JsCallExpression;
  /**
   * The member it calls: `load` in `record.load()` and in `record.load.promise()`. Undefined for
   * any other callee.
   */
  readonly member: string | undefined;
  /** Whether it calls the `.promise` of what it names. */
  readonly isPromise: boolean;
}

/** Every call, in source order. */
export const calls = fact((file): readonly Call[] =>
  nodes(file, "JS_CALL_EXPRESSION").map((node) => {
    const { callee } = node;
    const called = withoutPromise(callee);
    return {
      isPromise: called !== callee,
      member:
        called?.kind === "JS_STATIC_MEMBER_EXPRESSION"
          ? called.member?.text
          : undefined,
      node,
    };
  }),
);
