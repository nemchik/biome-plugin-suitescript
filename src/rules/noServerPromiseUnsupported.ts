import { ast, defineRule, registerDiagnostic } from "@biomejs/runtime/plugin";
import { moduleOfReceiver } from "../lib/module-calls.ts";
import { scriptSide } from "../lib/script-side.ts";

// Tier 3 (Oracle help, "Promises in SuiteScript 2.1 Server Scripts", subsect_24165317531,
// under "Differences Between SuiteScript 2.0 and SuiteScript 2.1"): "You can use the async
// and await keywords with supported APIs in the following modules: N/dataStore Module,
// N/http Module, N/https Module, N/llm Module, N/query Module, N/search Module,
// N/transaction Module" and "Note: Server-side Promise support is limited to these
// modules. Using Promises with unsupported module APIs results in an error."
// The type definitions declare `.promise` members on other modules (for client scripts),
// so noUnknownModuleMember does not report them. The rule is `error` because Oracle says
// the call fails (ADR 0013). Verified (2026.2): `N/record` promises work in a 2.1
// server script, against Oracle's list (C-043): `record.create.promise`,
// `Record.save.promise`, `record.load.promise` and `record.delete.promise` all resolve
// (docs/verification/results/server-promises-record.md, server-promises.md), so
// `N/record` is exempt. Whether the other modules' promises fail is unverified until
// the `server-promises-modules` probe runs (`N/file`, `N/email`, `N/render`).
// Only `<module>.<function>.promise(...)` on a loaded N/ module is seen. Client scripts
// support these promises, so only a module positively inferred as a server script is
// checked: a library may be shared with client scripts.
const SUPPORTED = new Set([
  "N/dataStore",
  "N/http",
  "N/https",
  "N/llm",
  "N/query",
  "N/record",
  "N/search",
  "N/transaction",
]);

export const noServerPromiseUnsupported = defineRule({
  query: ast("JS_CALL_EXPRESSION", { semantic: true }),
  run(node, { model }) {
    const callee = node.callee;
    if (callee?.kind !== "JS_STATIC_MEMBER_EXPRESSION") return;
    const [inner, member] = callee.children();
    if (member?.text !== "promise") return;
    if (inner?.kind !== "JS_STATIC_MEMBER_EXPRESSION") return;
    const receiver = inner.children()[0];
    const module = receiver && moduleOfReceiver(receiver, model);
    if (!module || SUPPORTED.has(module)) return;
    if (scriptSide(node) !== "server") return;
    registerDiagnostic(
      node,
      "error",
      `${inner.text}.promise() throws in server scripts: SuiteScript 2.1 supports server-side promises only in N/dataStore, N/http, N/https, N/llm, N/query, N/record, N/search and N/transaction. Call ${inner.text}() instead.`,
    );
  },
});
