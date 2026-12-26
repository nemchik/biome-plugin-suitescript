import {
  type AnyJsAstNode,
  ast,
  registerDiagnostic,
  type SemanticModel,
} from "@biomejs/runtime/plugin";
import { calledOn } from "../lib/ast.ts";
import { bareValue, bindingOf, isGivenOnce } from "../lib/bindings.ts";
import { defineRule } from "../lib/file.ts";
import { pathRead } from "../lib/parameter-read.ts";
import { callsSuiteql, SQL_HOLE, suiteqlText } from "../lib/suiteql.ts";
import { isOwnObject } from "../lib/traced-object.ts";

/** Quoted strings, quoted names and comments. */
const NOT_CODE = /'(?:[^']|'')*'|"[^"]*"|--[^\n]*|\/\*[\s\S]*?\*\//g;

const VALUE = `[\\d${SQL_HOLE}]+`;

/** What follows `ROWS` in the frame of a window: `OVER (ORDER BY offset ${dir} ROWS BETWEEN ...)`. */
const FRAME = `\\s+(?:BETWEEN|UNBOUNDED|CURRENT|${VALUE}\\s+(?:PRECEDING|FOLLOWING))\\b`;

/** An `OFFSET` with a number or an unknown value, unless it is 0 or a column before a frame. */
const OFFSET = new RegExp(
  `\\bOFFSET\\s+(?!0+\\s)${VALUE}\\s+ROWS?\\b(?!${FRAME})`,
  "i",
);

/** A function or a class, by the kind of its node. */
const FUNCTION_OR_CLASS = /^JS_(ARROW_FUNCTION|FUNCTION|CLASS)_/;

/** Whether `node` is a function or a class of this file, by its name or through variables. */
function isDeclaredHere(
  node: AnyJsAstNode | undefined,
  model: SemanticModel,
): boolean {
  const read = pathRead(node, model, bareValue);
  if (!read || read.fn || read.path.length > 0) return false;
  const declared = bindingOf(read.start, model);
  // A parameter's name is no function, but the name of `x => ...` has the function as parent.
  const parent = declared?.syntax().parent?.kind;
  if (
    !FUNCTION_OR_CLASS.test(read.start.kind) &&
    !(parent && /^JS_(FUNCTION|CLASS)_/.test(parent))
  )
    return false;
  return [
    ...read.through.map((t) => t.binding),
    ...(declared ? [declared] : []),
  ].every((binding) => isGivenOnce(binding, model));
}

// Oracle's AI connector skill (SKILL.md, the SuiteQL checklist): "No OFFSET/FETCH - use
// ROWNUM pagination" (the skill has a long dash). The SAFE guide's pitfall 46 (SKILL.md) says
// the opposite: "use pagination with `runPaged()` or SuiteQL with OFFSET". A test settled it
// for the first (C-042); it is wrong about `FETCH`, which this rule leaves alone.
// Verified: a literal `OFFSET n ROWS` after an `ORDER BY` runs and is ignored without an
// error, in `runSuiteQL` and in a subquery
// (docs/verification/results/suiteql-offset-params.md) and in `runSuiteQLPaged`
// (suiteql-offset-paged.md). Lower case and `OFFSET` after a join were seen through the AI
// connector only (suiteql-syntax.md). Unverified, inferred from the same pages: `ROW` for
// `ROWS`, a query with no `ORDER BY`, and the `.promise` forms. The query gives the wrong
// rows silently, so the rule is `error`, in `recommended` (ADR 0013).
// An interpolated or concatenated value is a literal by the time NetSuite reads the query. It
// may be 0 for the first page, but no other page works. It could also hold a `?`, which fails
// to parse: the query is broken then too. So neither makes the report a guess (ADR 0005). A
// 0 or a `?` in a same-file `const` is read, and not reported.
// Not reported: `OFFSET ? ROWS`, which fails to parse and so is not ignored
// (suiteql-offset-params.md, suiteql-offset-paged.md); `OFFSET n` without `ROWS`, which
// fails to parse too (seen for `OFFSET 2` through the AI connector: suiteql-syntax.md); and
// `OFFSET 0 ROWS`, which skips nothing.
// The message suggests what was seen to page: `runSuiteQLPaged` without an `OFFSET`
// (suiteql-offset-paged.md) and `ROWNUM` in a subquery (suiteql-rownum-paging.md).
// Calls are matched as `noSuiteQLLimit` does, but not on what is surely the project's own
// object, function or class: its `runSuiteQL` may read the `OFFSET` and page by itself (#400,
// ADR 0005).
export const noSuiteQLOffset = defineRule({
  query: ast("JS_CALL_EXPRESSION", { semantic: true }),
  run(node, { model }) {
    if (!callsSuiteql(node)) return;
    const sql = suiteqlText(node, model).replace(NOT_CODE, " ");
    if (!OFFSET.test(sql)) return;
    const object = calledOn(node);
    if (isOwnObject(object, model) || isDeclaredHere(object, model)) return;
    registerDiagnostic(
      node,
      "error",
      "SuiteQL ignores OFFSET without an error, so no row is skipped: page with runSuiteQLPaged and no OFFSET, or with ROWNUM in a subquery.",
    );
  },
});
