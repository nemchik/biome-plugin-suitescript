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

/** A set operator. */
const SET = /\b(?:UNION|INTERSECT|MINUS)\b/i;

/** A set operator with anything but a `SELECT` after it, such as a branch in parentheses. */
const OTHER_BRANCH =
  /\b(?:UNION\b(?!(?:\s+ALL\b)?\s*SELECT\b)|(?:INTERSECT|MINUS)\b(?!\s*SELECT\b))/i;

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
  if (!/^\s*SELECT\b/i.test(sql) || !SET.test(sql) || OTHER_BRANCH.test(sql))
    return;
  return /\b(?:INTERSECT|MINUS)\b/i.test(sql) ? "other" : "union";
}

/** Whether a query, or a subquery in it, ends in a `FETCH` that NetSuite ignores. */
function hasIgnoredFetch(sql: string): boolean {
  /** Each open pair of parentheses: its text in parts, without what the pairs in it hold. */
  const open: { afterFrom: boolean; parts: string[] }[] = [
    { afterFrom: false, parts: [] },
  ];
  // Not `split`, which takes the square of the query's length in Biome's plugin runtime
  // (test/long-queries.test.ts). Nor is the text of a pair read before the pair ends.
  for (const part of sql.match(/[()]|[^()]+/g) ?? []) {
    const parts = open.at(-1)?.parts ?? [];
    if (part === "(") {
      open.push({
        afterFrom: /\bFROM\s*$/i.test(parts.at(-1) ?? ""),
        parts: [],
      });
    } else if (part === ")") {
      const closed = open.pop();
      const around = open.at(-1);
      if (!closed || !around) return false;
      const group = closed.parts.join("");
      const query = group.replace(FETCH, "");
      const isUnion = setOf(query) === "union";
      if (isUnion && query !== group && closed.afterFrom) return true;
      around.parts.push(isUnion && query === group ? UNION_GROUP : "()");
    } else parts.push(part);
  }
  const whole = open[0]?.parts.join("") ?? "";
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
// subquery and `FETCH` is outside it, for the two unions also with an `ORDER BY n` outside it,
// which the message suggests. An `ORDER BY n` left inside with the union failed there. The
// query gives the wrong rows silently, so the rule is `error`, in `recommended` (ADR 0013),
// and not in `minimal`, because the file runs (ADR 0016).
// After the unions with `ORDER BY n`, a column name, it failed to parse on the same page, and
// was ignored with simpler branches (suiteql-fetch-union-more). Both are broken and have the
// same fix, so it is reported, and the message covers both.
// Verified (docs/verification/results/suiteql-fetch-union-more.md), ignored too:
// `runSuiteQLPaged` and `runSuiteQL.promise`, lower case, `FETCH NEXT` after `INTERSECT` or
// `MINUS`, four sets with two different operators, and an `ORDER BY` in the parentheses with
// the union, before the `FETCH` in them or after them.
// Unverified, inferred from both pages, which asked for one row over literal rows: other
// queries and counts, and `runSuiteQLPaged.promise`.
// Not reported, though the second page shows that the `FETCH` is ignored there too: each branch
// in parentheses, `INTERSECT` or `MINUS` in parentheses, in a subquery with the `FETCH` or
// with an `ORDER BY`, a set with a `WITH`, a whole query in parentheses with the `FETCH` in
// them, `ROW`, a set in double parentheses, and a `;` at the end.
// Not reported, because the rows are not silently wrong in that way (the same page): a last
// branch in parentheses with its own `FETCH`, which limits the whole set, and a bound
// `FETCH FIRST ?`, which fails to parse with or without a set.
// Not reported, because it was not tested: a union in parentheses with an `ORDER BY` after
// them, a set with an `OFFSET`, one in `IN (...)` with its `FETCH`, and `INTERSECT ALL`.
// An interpolated or concatenated part is accepted only where it is an operand or the number
// of rows. Elsewhere it could hold a branch or the parentheses of a subquery, which would make
// the report a guess (ADR 0005). For the same reason a `runSuiteQL` that is surely the
// project's own is left alone, as in `noSuiteQLOffset`: it may limit the rows itself.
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
      "A FETCH directly after a UNION, INTERSECT or MINUS does not limit the rows in SuiteQL, and often gives no error: put the set in a subquery, and the ORDER BY and the FETCH outside it.",
    );
  },
});
