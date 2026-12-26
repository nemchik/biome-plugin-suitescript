import { ast, registerDiagnostic } from "@biomejs/runtime/plugin";
import { defineRule } from "../lib/file.ts";
import {
  callsOwnSuiteql,
  callsSuiteql,
  SQL_HOLE,
  suiteqlCode,
} from "../lib/suiteql.ts";

/** A `FETCH` at the end, with a number or an unknown value. */
const FETCH = new RegExp(
  `\\bFETCH\\s+(?:FIRST|NEXT)\\s+[\\d${SQL_HOLE}]+\\s+ROWS\\s+ONLY\\s*$`,
  "i",
);

/** An unknown value in the place of an operand: a value, a column, a table or a condition. */
const OPERAND = new RegExp(
  `([=<>,]|\\b(?:SELECT|FROM|JOIN|ON|WHERE|AND|OR|BY|LIKE|BETWEEN))\\s*${SQL_HOLE}`,
  "gi",
);

/**
 * What `hasIgnoredFetch` puts for a union in parentheses; for any others it puts `()`. It
 * holds no operator, or `setOf` would take it for one of the query around it.
 */
const UNION_GROUP = "(set)";

/**
 * Which set operators a query has, given without what its parentheses hold: only unions, or
 * others too. Undefined for no set, and for a query that was not tested or cannot be read.
 */
function setOf(sql: string): "union" | "other" | undefined {
  // A `ROWS` here is an OFFSET or another FETCH. An unknown part that is no operand may be a
  // branch or a clause.
  if (/\bROWS\b/i.test(sql) || sql.replace(OPERAND, "$1 x").includes(SQL_HOLE))
    return;
  const branches = sql.split(/\b(?:UNION(?:\s+ALL)?|INTERSECT|MINUS)\b/i);
  if (branches.length < 2 || !branches.every((b) => /^\s*SELECT\b/i.test(b)))
    return;
  return /\b(?:INTERSECT|MINUS)\b/i.test(sql) ? "other" : "union";
}

/** Whether a query, or a subquery in it, ends in a `FETCH` that NetSuite ignores. */
function hasIgnoredFetch(sql: string): boolean {
  /** The text of each open pair of parentheses, without what the pairs in it hold. */
  const open = [""];
  for (const part of sql.split(/([()])/)) {
    if (part === "(") {
      open.push("");
      continue;
    }
    let text = part;
    if (part === ")") {
      const group = open.pop() ?? "";
      if (open.length === 0) return false;
      const before = open[open.length - 1] ?? "";
      const query = group.replace(FETCH, "");
      const isUnion = setOf(query) === "union";
      if (isUnion && query !== group && /\bFROM\s*$/i.test(before)) return true;
      text = isUnion && query === group ? UNION_GROUP : "()";
    }
    open[open.length - 1] += text;
  }
  const [whole = ""] = open;
  const query = whole.replace(FETCH, "");
  if (open.length > 1 || query === whole) return false;
  if (query.trim() === UNION_GROUP) return true;
  const set = setOf(query);
  return set === "union" || (set === "other" && !/\bORDER\s+BY\b/i.test(query));
}

// No Oracle source mentions it. The SAFE guide
// (references/appendices/appendix-perf-queries.md, "SuiteQL Syntax Reminders") says "Row
// limiting: Use `FETCH FIRST N ROWS ONLY` or `WHERE ROWNUM <= N` (not `LIMIT`)", without this
// exception. A test showed it (C-042), so the rule rests on that.
// Verified (docs/verification/results/suiteql-fetch-union.md): `FETCH FIRST n ROWS ONLY` is
// ignored without an error directly after a `UNION`, `UNION ALL`, `INTERSECT` or `MINUS`. For
// the two unions also as `FETCH NEXT`, after `ORDER BY 1`, after the union in parentheses, and
// in a subquery in `FROM` that holds the union. It limits all the rows when the set is in a
// subquery and `FETCH` is outside it, which the message suggests. The query gives the wrong
// rows silently, so the rule is `error`, in `recommended` (ADR 0013), and not in `minimal`,
// because the file runs (ADR 0016).
// After the unions with `ORDER BY n`, a column name, it failed to parse on the same page, and
// was ignored with simpler branches through the AI connector (#403). Both are broken and have
// the same fix, so it is reported, and the message covers both.
// Unverified, inferred from the same page, which ran `FETCH FIRST 1` over literal rows: other
// queries and counts, `runSuiteQLPaged` and the `.promise` forms, lower
// case, `FETCH NEXT` after `INTERSECT` or `MINUS`, and a set with different operators.
// Not reported, because it was not tested: a branch in parentheses (a last one with its own
// `FETCH` limited the whole union through the AI connector: #404), a union in parentheses with
// an `ORDER BY` after them, `INTERSECT` or `MINUS` in parentheses, in a subquery with the
// `FETCH` or with an `ORDER BY`, a set with a `WITH` or an `OFFSET`, one with the `FETCH` in
// parentheses that do not directly follow `FROM`, a bound `FETCH FIRST ?`, and `ROW`.
// An interpolated or concatenated part is accepted only where it is an operand or the number of
// rows. Elsewhere it could hold a branch or the parentheses of a subquery, which would make the
// report a guess (ADR 0005). For the same reason a `runSuiteQL` that is surely the project's own
// is left alone, as in `noSuiteQLOffset`: it may limit the rows itself.
export const noSuiteQLFetchAfterUnion = defineRule({
  query: ast("JS_CALL_EXPRESSION", { semantic: true }),
  run(node, { model }) {
    if (!callsSuiteql(node)) return;
    const sql = suiteqlCode(node, model);
    if (!/\bFETCH\b/i.test(sql) || !hasIgnoredFetch(sql)) return;
    if (callsOwnSuiteql(node, model)) return;
    registerDiagnostic(
      node,
      "error",
      "A FETCH directly after a UNION, INTERSECT or MINUS does not limit the rows in SuiteQL, and often gives no error: put the set in a subquery and the FETCH outside it.",
    );
  },
});
