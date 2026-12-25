import type { AnyJsAstNode } from "@biomejs/runtime/plugin";
import { ast, registerDiagnostic } from "@biomejs/runtime/plugin";
import { descendants } from "../lib/ast.ts";
import { callOrBoundCall, unwrap } from "../lib/bindings.ts";
import { classify } from "../lib/classify.ts";
import { defineRule } from "../lib/file.ts";
import { propertyKeyName } from "../lib/options.ts";
import { isOwnObject } from "../lib/traced-object.ts";

const LINE_COUNT = /\.getLineCount$/;

// Tier 1 (upgrade skill, references/breaking-changes.md, "3. 0-Based vs 1-Based Sublist
// Indexing"): "SuiteScript 1.0 uses **1-based** line numbering for sublists. SuiteScript 2.1
// uses **0-based** indexing", and its common mistake: "Using 1-based indexing in SS2.1; the
// first line is `0`, not `1`. Off-by-one errors cause `SSS_INVALID_SUBLIST_OPERATION` or
// access the wrong line", shown as `for (let i = 1; i <= lineCount; i++)` with `line: i`
// ("WRONG -- skips first line, errors on last"). SKILL.md validation check #6 rates
// "1-based indexing" High ("likely bugs if not fixed"). Oracle's documentation (Tier 3,
// Record.findSublistLineWithValue) agrees: "line indexing begins at 0 with SuiteScript 2.x".
// `error` (ADR 0013): the loop silently skips the first line whatever happens on the last.
// The message does not claim the last iteration throws: the type definitions (Tier 2,
// Record.getSublistValue) say a line that does not exist gives `undefined` in standard
// mode and throws `SSS_INVALID_SUBLIST_OPERATION` in dynamic mode, where the skill's
// sample (a standard-mode `rec`) says it errors (C-036). Verified for the type
// definitions (docs/verification/results/record-sublist-line-index.md): lines count from
// 0, and a read past the last line gives `undefined` in standard mode and throws in
// dynamic mode.
// Only a `for` loop is reported, and only when all three hold: the counter starts at 1, the
// test is `i <= <line count>` (a `getLineCount` call, or a variable declared from one and
// never reassigned), and the body passes the counter as `line: i`. A count from one of the
// project's own objects is left out (#390). A helper function's parameter is taken for a
// record: only SuiteScript has a method of this name (ADR 0005).
export const noOneBasedSublistLoop = defineRule({
  query: ast("JS_FOR_STATEMENT", { semantic: true }),
  run(node, { model }) {
    const counter = counterStartingAtOne(node.initializer);
    if (!counter) return;
    const test = unwrap(node.test);
    if (test?.kind !== "JS_BINARY_EXPRESSION") return;
    const { left, right, operatorToken } = test;
    const bound =
      operatorToken === "<=" && isIdentifier(left, counter)
        ? right
        : operatorToken === ">=" && isIdentifier(right, counter)
          ? left
          : undefined;
    const count = callOrBoundCall(bound, LINE_COUNT, model);
    if (!count) return;
    if (!node.body || !passesAsLine(node.body, counter)) return;
    if (isOwnObject(count.callee?.children()[0], model)) return;
    if (!classify(node).inSuiteScriptModule) return;
    registerDiagnostic(
      test,
      "error",
      `Sublist lines start at 0 in SuiteScript 2.1: this loop skips the first line and goes one past the last. Start ${counter} at 0 and loop while ${counter} < the line count.`,
    );
  },
});

/** The counter a `for` initializer sets to 1 (`let i = 1` or `i = 1`). */
function counterStartingAtOne(
  initializer: AnyJsAstNode | undefined,
): string | undefined {
  if (initializer?.kind === "JS_VARIABLE_DECLARATION") {
    const declarators = [...descendants(initializer)].filter(
      (d) => d.kind === "JS_VARIABLE_DECLARATOR",
    );
    if (declarators.length !== 1) return undefined;
    const declarator = declarators[0];
    if (declarator?.kind !== "JS_VARIABLE_DECLARATOR") return undefined;
    const value = declarator.initializer?.expression;
    if (declarator.id?.kind !== "JS_IDENTIFIER_BINDING" || value?.text !== "1")
      return undefined;
    return declarator.id.text;
  }
  if (initializer?.kind === "JS_ASSIGNMENT_EXPRESSION") {
    const { left, operatorToken, right } = initializer;
    if (
      operatorToken !== "=" ||
      left?.kind !== "JS_IDENTIFIER_ASSIGNMENT" ||
      right?.text !== "1"
    )
      return undefined;
    return left.text;
  }
  return undefined;
}

const isIdentifier = (node: AnyJsAstNode | undefined, name: string) =>
  node?.kind === "JS_IDENTIFIER_EXPRESSION" && node.text === name;

/** Whether the loop body has an object property `line: <counter>`. */
function passesAsLine(body: AnyJsAstNode, counter: string): boolean {
  for (const member of descendants(body)) {
    if (member.kind !== "JS_PROPERTY_OBJECT_MEMBER") continue;
    if (
      propertyKeyName(member) === "line" &&
      isIdentifier(member.value, counter)
    )
      return true;
  }
  return false;
}
