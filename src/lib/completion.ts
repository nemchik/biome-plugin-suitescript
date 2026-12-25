// How a function's body can end, read from its statements: where control flow goes, with
// no knowledge of what a condition or another file's function evaluates to.
import type {
  AnyJsAstNode,
  AnyJsExpression,
  AnyJsStatement,
  JsFunctionBody,
  JsLabel,
  SemanticModel,
} from "@biomejs/runtime/plugin";
import { declarationOf, initializerOf, unwrap } from "./bindings.ts";

/** The ways a statement or a body can end. A throw is none of them. */
interface Completion {
  /** Control reaches its end. */
  end: boolean;
  /** A `return;` with no value. */
  bareReturn: boolean;
  /** A `return <value>;`. */
  valueReturn: boolean;
  /** The jumps out of it: `break`, `continue`, or either with a label (`break lines`). */
  jumps: ReadonlySet<string>;
}

const ends = (end: boolean, more: Partial<Completion> = {}): Completion => ({
  bareReturn: false,
  end,
  jumps: new Set(),
  valueReturn: false,
  ...more,
});

/** Every ending of `parts`, but for the end itself, which is `end`. */
const union = (end: boolean, parts: readonly Completion[]): Completion => ({
  bareReturn: parts.some((p) => p.bareReturn),
  end,
  jumps: new Set(parts.flatMap((p) => [...p.jumps])),
  valueReturn: parts.some((p) => p.valueReturn),
});

/** `completion` without the jumps that stop at the statement around it. */
const without = (
  { jumps, ...rest }: Completion,
  end: boolean,
  ...stopped: string[]
): Completion => ({
  ...rest,
  end,
  jumps: new Set([...jumps].filter((j) => !stopped.includes(j))),
});

const jump = (keyword: string, label: JsLabel | undefined) =>
  ends(false, {
    jumps: new Set([label ? `${keyword} ${label.text.trim()}` : keyword]),
  });

/** Whether a loop's test never ends it: missing (`for (;;)`), `true` or a number but 0. */
function alwaysTrue(test: AnyJsExpression | undefined): boolean {
  const text = unwrap(test)?.text.trim();
  return text === undefined || text === "true" || Number(text) > 0;
}

/** The body of the function in this file that `call` calls by name, unless it is async or a generator. */
function calledBody(
  call: AnyJsAstNode | undefined,
  model: SemanticModel,
): JsFunctionBody | undefined {
  if (call?.kind !== "JS_CALL_EXPRESSION") return undefined;
  const binding = declarationOf(call.callee, model);
  const fn =
    binding?.parent?.kind === "JS_FUNCTION_DECLARATION"
      ? binding.parent
      : initializerOf(binding);
  if (
    fn?.kind !== "JS_FUNCTION_DECLARATION" &&
    fn?.kind !== "JS_FUNCTION_EXPRESSION" &&
    fn?.kind !== "JS_ARROW_FUNCTION_EXPRESSION"
  )
    return undefined;
  if (fn.asyncToken || ("starToken" in fn && fn.starToken)) return undefined;
  return fn.body?.kind === "JS_FUNCTION_BODY" ? fn.body : undefined;
}

/** The work of finding a completion, which yields each part whose own it needs first. */
type Steps = Generator<Steps, Completion, Completion>;

/** Runs `steps` and all they yield in a loop, for the reason `descendants` is one. */
function run(steps: Steps): Completion {
  const waiting = [steps];
  let found = ends(true);
  for (let next = waiting.at(-1); next; next = waiting.at(-1)) {
    const { done, value } = next.next(found);
    if (done) {
      waiting.pop();
      found = value;
    } else waiting.push(value);
  }
  return found;
}

/**
 * How `body` can end. Every condition is taken as able to go either way (but for an
 * endless loop's), any `try` as able to throw, and a `switch` with no `default` as able
 * to match no case. A call to a function in this file that never returns ends the path;
 * any other call is taken to return, so a helper from another file that always throws
 * is not seen.
 */
export function bodyCompletion(
  body: JsFunctionBody,
  model: SemanticModel,
  depth = 0,
): Completion {
  function* list(statements: readonly AnyJsStatement[]): Steps {
    const reached: Completion[] = [];
    for (const s of statements) {
      const completion = yield statement(s);
      reached.push(completion);
      if (!completion.end) return union(false, reached);
    }
    return union(true, reached);
  }

  function* statement(node: AnyJsStatement | undefined): Steps {
    switch (node?.kind) {
      case "JS_RETURN_STATEMENT":
        return ends(
          false,
          node.argument ? { valueReturn: true } : { bareReturn: true },
        );
      case "JS_THROW_STATEMENT":
        return ends(false);
      case "JS_BREAK_STATEMENT":
        return jump("break", node.label);
      case "JS_CONTINUE_STATEMENT":
        return jump("continue", node.label);
      case "JS_BLOCK_STATEMENT":
        return yield list(node.statements);
      case "JS_WITH_STATEMENT":
        return yield statement(node.body);
      case "JS_EXPRESSION_STATEMENT": {
        const called = calledBody(unwrap(node.expression), model);
        // Three calls deep, so functions that call each other do not go on for ever.
        if (!called || depth >= 3) return ends(true);
        const result = bodyCompletion(called, model, depth + 1);
        return ends(result.end || result.bareReturn || result.valueReturn);
      }
      case "JS_IF_STATEMENT": {
        // A loop down a long `else if` chain, for the reason `descendants` is one.
        const branches: Completion[] = [];
        let last: AnyJsStatement | undefined = node;
        while (last?.kind === "JS_IF_STATEMENT") {
          branches.push(yield statement(last.consequent));
          last = last.elseClause?.alternate;
        }
        branches.push(yield statement(last));
        return union(
          branches.some((b) => b.end),
          branches,
        );
      }
      case "JS_LABELED_STATEMENT": {
        const label = node.label?.text.trim();
        const inner = yield statement(node.body);
        return without(
          inner,
          inner.end || inner.jumps.has(`break ${label}`),
          `break ${label}`,
          `continue ${label}`,
        );
      }
      case "JS_FOR_IN_STATEMENT":
      case "JS_FOR_OF_STATEMENT":
        return without(yield statement(node.body), true, "break", "continue");
      case "JS_FOR_STATEMENT":
      case "JS_WHILE_STATEMENT": {
        const inner = yield statement(node.body);
        return without(
          inner,
          !alwaysTrue(node.test) || inner.jumps.has("break"),
          "break",
          "continue",
        );
      }
      case "JS_DO_WHILE_STATEMENT": {
        const inner = yield statement(node.body);
        const tested = inner.end || inner.jumps.has("continue");
        return without(
          inner,
          (tested && !alwaysTrue(node.test)) || inner.jumps.has("break"),
          "break",
          "continue",
        );
      }
      case "JS_SWITCH_STATEMENT": {
        const clauses: Completion[] = [];
        for (const c of node.cases) clauses.push(yield list(c.consequent));
        const all = union(false, clauses);
        return without(
          all,
          !node.cases.some((c) => c.kind === "JS_DEFAULT_CLAUSE") ||
            !!clauses.at(-1)?.end ||
            all.jumps.has("break"),
          "break",
        );
      }
      case "JS_TRY_STATEMENT":
      case "JS_TRY_FINALLY_STATEMENT": {
        const parts = [yield statement(node.body)];
        if (node.catchClause)
          parts.push(yield statement(node.catchClause.body));
        const tried = union(
          parts.some((p) => p.end),
          parts,
        );
        if (node.kind === "JS_TRY_STATEMENT") return tried;
        const last = yield statement(node.finallyClause?.body);
        // A finally that does not end replaces how the try and the catch did.
        return last.end ? union(tried.end, [tried, last]) : last;
      }
      default:
        return ends(true);
    }
  }

  return run(list(body.statements));
}
