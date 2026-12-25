import type { AnyJsAstNode } from "@biomejs/runtime/plugin";
import { ast, registerDiagnostic } from "@biomejs/runtime/plugin";
import { callOrBoundCall } from "../lib/bindings.ts";
import { classify } from "../lib/classify.ts";
import { defineRule } from "../lib/file.ts";
import { isOwnObject } from "../lib/traced-object.ts";

const FIND_LINE = /\.findSublistLineWithValue$/;

/** `<line> <operator> <literal>` forms that treat line 0 as "not found". */
const WRONG: Record<string, string> = {
  "<=0": "< 0",
  "<1": "< 0",
  ">=1": ">= 0",
  ">0": ">= 0",
};

/** The operator seen from the other side: `0 < x` is `x > 0`. */
const FLIPPED: Record<string, string> = {
  "<": ">",
  "<=": ">=",
  ">": "<",
  ">=": "<=",
};

// Tier 1 (upgrade skill): references/api-mapping.json maps `nlapiFindLineItemValue` to
// `Record.findSublistLineWithValue` with the breaking change "Returns 0-based index in SS2 vs
// 1-based in SS1"; references/conversion-guide.md: "Returns 0-based line index, or -1 if not
// found". Oracle's documentation (Tier 3, Record.findSublistLineWithValue) agrees: "Note that
// line indexing begins at 0 with SuiteScript 2.x" and "A line number as a number, or -1 if not
// found". In 1.0, 0 meant "not found", so `> 0` was the found check; in 2.1 it misses a match
// on the first line. `error` (ADR 0013): a silently wrong result, not a throw. Verified
// (docs/verification/results/record-sublist-line-index.md): it returns 0 for a value on the
// first line and -1 for a missing one, in standard and dynamic mode.
// Reported: the result (the call itself, or a variable declared from it and never reassigned)
// compared with `> 0`, `>= 1`, `<= 0` or `< 1`, either way round. A truthiness check
// (`if (line)`) is a different mistake and is not reported. Nor is a call on one of the project's
// own objects (#390). A helper function's parameter is taken for a record: only SuiteScript has
// a method of this name (ADR 0005).
export const noFindLineGreaterThanZero = defineRule({
  query: ast("JS_BINARY_EXPRESSION", { semantic: true }),
  run(node, { model }) {
    const operator = node.operatorToken ?? "";
    if (!(operator in FLIPPED)) return;
    const { left, right } = node;
    const fix =
      compared(left, operator, right, model) ??
      compared(right, FLIPPED[operator] ?? "", left, model);
    if (!fix || !classify(node).inSuiteScriptModule) return;
    registerDiagnostic(
      node,
      "error",
      `findSublistLineWithValue() returns 0 for the first line and -1 when nothing matches: compare with ${fix} instead.`,
    );
  },
});

/** The right comparison when `line <operator> literal` is a wrong one on a found line. */
function compared(
  line: AnyJsAstNode | undefined,
  operator: string,
  literal: AnyJsAstNode | undefined,
  model: Parameters<typeof callOrBoundCall>[2],
): string | undefined {
  if (literal?.kind !== "JS_NUMBER_LITERAL_EXPRESSION") return undefined;
  const fix = WRONG[`${operator}${literal.text}`];
  const call = fix ? callOrBoundCall(line, FIND_LINE, model) : undefined;
  if (!call || isOwnObject(call.callee?.children()[0], model)) return undefined;
  return `\`${fix}\``;
}
