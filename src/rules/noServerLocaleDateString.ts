import { ast, registerDiagnostic } from "@biomejs/runtime/plugin";
import { resolveConst } from "../lib/bindings.ts";
import { classify } from "../lib/classify.ts";
import { defineRule } from "../lib/file.ts";
import { callArguments, hasSpread, propertyValue } from "../lib/options.ts";

// Tier 3 (Oracle help, "Formats for Converting Dates to Local Date Strings",
// subsect_159526522746, under "Differences Between SuiteScript 2.0 and SuiteScript 2.1"):
// "In SuiteScript 2.0, the toLocalDateString() method returns the date in long format
// ... In SuiteScript 2.1, ... the date is returned in short format" (D-09, C-028).
// Verified (2026.2): in a 2.1 server script `toLocaleDateString`, `toLocaleTimeString`
// and `toLocaleString` honour a locale and options (C-028:
// docs/verification/results/date-locale-string.md, server-locale-date.md), and without
// a `timeZone` option they render in the server's zone (`Intl` reports
// America/Los_Angeles), not the running user's time zone preference (America/New_York
// in the run) nor the company's (a run with the company zone set to Central still
// rendered in Pacific); `N/format`'s `format.format` follows the user's preference
// (docs/verification/results/server-locale-timezone.md). A `Date` from `format.parse`
// with a `timezone` holds the true instant, but all three methods still render it in
// the server's locale and zone (docs/verification/results/format-parse-timezone.md,
// format-parse-locale-methods.md). The code
// runs and returns a plausible string in the wrong zone for most users, but whether
// the server's zone is wrong depends on intent, so the rule is `warn` (ADR 0013). It
// is in `recommended` by the maintainer's decision (2026-12-16), an override of the
// default placement (no source states it as a requirement, docs/rule-priority.md):
// the default zone is a fixed server zone that no account or user setting controls,
// so the output is wrong for every user outside it. It reports `toLocaleDateString` and `toLocaleTimeString` on
// any receiver (only `Date` has them) and `toLocaleString` only on a `new Date(...)` or
// a `const` bound to one (numbers and arrays have it too), when the call has no
// options or an options literal without `timeZone` (a spread or a variable may hold
// one, so those are left alone). Only a module positively inferred as a server script
// is checked: a client script runs in the user's browser and time zone, and a library
// may be shared with one.
const DATE_ONLY = new Set(["toLocaleDateString", "toLocaleTimeString"]);

export const noServerLocaleDateString = defineRule({
  query: ast("JS_CALL_EXPRESSION", { semantic: true }),
  run(node, { model }) {
    const callee = node.callee;
    if (callee?.kind !== "JS_STATIC_MEMBER_EXPRESSION") return;
    const [receiver, member] = callee.children();
    const name = member?.text;
    if (!receiver || !name) return;
    if (!DATE_ONLY.has(name)) {
      if (name !== "toLocaleString") return;
      const value = resolveConst(receiver, model);
      if (value?.kind !== "JS_NEW_EXPRESSION") return;
      if (value.children()[0]?.text !== "Date") return;
    }
    const options = callArguments(node)[1];
    if (options) {
      if (options.kind !== "JS_OBJECT_EXPRESSION") return;
      if (hasSpread(options) || propertyValue(options, "timeZone")) return;
    }
    if (classify(node).side !== "server") return;
    registerDiagnostic(
      node,
      "warning",
      `${name}() in a server script uses the server's time zone, not the user's time zone preference; use N/format's format.format() or pass an explicit timeZone option.`,
    );
  },
});
