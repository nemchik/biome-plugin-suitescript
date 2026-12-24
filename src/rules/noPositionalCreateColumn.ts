import { ast, registerDiagnostic } from "@biomejs/runtime/plugin";
import { defineRule } from "../lib/file.ts";
import { moduleCall } from "../lib/module-calls.ts";
import { callArguments } from "../lib/options.ts";

const STRINGS = ["JS_STRING_LITERAL_EXPRESSION", "JS_TEMPLATE_EXPRESSION"];

// Tier 1, upgrade skill, references/breaking-changes.md, "2. Options Objects vs
// Positional Parameters": "SS1.0 used positional parameters. SS2.1 uses a single
// options object with named properties." Its "Common Mistake" adds "Passing
// positional arguments to SS2.1 methods instead of an options object", with
// `record.load('customer', 456)` marked "WRONG -- positional parameters don't
// work". SKILL.md's sample assessment rates "Positional params -> options
// objects" Medium ("code will work but is not idiomatic SS2.1").
// The skill's platform claim is false for `search.createColumn`: a field id
// (`createColumn('entityid')`) and a name with a join (`createColumn('email',
// 'salesrep')`) build the same column as the options form, and a search with
// such columns returns the same rows (NetSuite 2026.2,
// docs/verification/results/search-createcolumn-string.md, C-044). The
// recommendation stands (docs/rule-priority.md, "Verified facts"), so this is
// a convention, not a failure: `warn` (ADR 0013). It is in `recommended` because
// "Positional parameters" is one of the skill's validation checks (SKILL.md, check
// #7) and a call that fails one is a stated requirement. It is a separate rule from
// noPositionalOptions, which keeps `error` for the calls the verification does
// not cover, because a rule has one level (ADR 0002).
// Oracle's search.createColumn(options) page and the type definitions (Tier 2,
// `createColumn(options: CreateSearchColumnOptions)`) document only the options
// object. A string column in `search.create({ columns })` is documented there
// and is left alone.
export const noPositionalCreateColumn = defineRule({
  query: ast("JS_CALL_EXPRESSION", { semantic: true }),
  run(node, { model }) {
    const call = moduleCall(node, model);
    if (call?.module !== "N/search" || call.fn !== "createColumn") return;
    const args = callArguments(node);
    const first = args[0];
    if (!first) return;
    if (STRINGS.includes(first.kind) || args.length > 1) {
      registerDiagnostic(
        first,
        "warning",
        "Pass search.createColumn() an options object ({ name, join }), not a field id and join: SuiteScript 2.1 uses options objects.",
      );
    }
  },
});
