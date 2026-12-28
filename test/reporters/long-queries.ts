// Reports how long the rules that read the clauses of a SuiteQL query take on each call, for
// test/long-queries.test.ts. They run from src/, and what they report stays beside the time.
import { ast, registerDiagnostic } from "@biomejs/runtime/plugin";
import { asWritten, defineRule } from "../../src/lib/file.ts";
import { noSuiteQLFetchAfterUnion } from "../../src/rules/noSuiteQLFetchAfterUnion.ts";
import { noSuiteQLLimit } from "../../src/rules/noSuiteQLLimit.ts";
import { noSuiteQLOffset } from "../../src/rules/noSuiteQLOffset.ts";

const rules = [noSuiteQLFetchAfterUnion, noSuiteQLLimit, noSuiteQLOffset].map(
  (rule) => {
    const old = asWritten(rule);
    // test/facts.test.ts times a rule over facts: give it a long query there.
    if (!old)
      throw new Error("a rule moved to facts, and is timed here no more");
    return old;
  },
);

export const longQueries = defineRule({
  query: ast("JS_CALL_EXPRESSION", { semantic: true }),
  run(node, context) {
    const start = Date.now();
    for (const rule of rules) rule.run(node, context);
    registerDiagnostic(node, "information", `${Date.now() - start} ms`);
  },
});
