import { ast, defineRule, registerDiagnostic } from "@biomejs/runtime/plugin";
import { moduleOfReceiver } from "../lib/module-calls.ts";
import { scriptSide } from "../lib/script-side.ts";
import { SERVER_PROMISE_MEMBERS } from "../lib/server-promise-members.ts";

// Tier 3 (Oracle help, "Promises in SuiteScript 2.1 Server Scripts", subsect_24165317531,
// under "Differences Between SuiteScript 2.0 and SuiteScript 2.1"): "You can use the async
// and await keywords with supported APIs in the following modules: N/dataStore Module,
// N/http Module, N/https Module, N/llm Module, N/query Module, N/search Module,
// N/transaction Module" and "Note: Server-side Promise support is limited to these
// modules. Using Promises with unsupported module APIs results in an error."
// Verified (2026.2, C-043): Oracle's list is wrong for most modules, and the platform
// decides by whether the member exists. The server's own list of the functions that
// carry `.promise` (docs/verification/results/server-promise-members.md, kept in
// src/lib/server-promise-members.ts) has 21 modules with promise members, 15 of them
// not on Oracle's list, and none at all on `N/dataStore`, which is. Every unlisted
// promise form that was called reached the real implementation, resolving or rejecting
// as the synchronous call returned or threw: `N/record`
// (docs/verification/results/server-promises-record.md, server-promises.md), `N/email`
// (server-promises-modules.md), `N/action`, `N/dataset`, `N/documentCapture`,
// `N/machineTranslation` and `N/currentRecord` (server-promises-other-modules.md).
// Calling the `.promise` of a function that has none throws a TypeError (not a
// function): verified for `N/file` (`load`, `delete`) and `N/render` (`xmlToPdf`)
// (server-promises-modules.md).
// So the rule reports only a `.promise` the server does not have, which always throws:
// `error` (ADR 0013), in `recommended`. The type definitions declare some of these
// members for client scripts, so noUnknownModuleMember does not report them.
// A module that loaded with no promise member has every `.promise` call reported; a
// module the run did not see (failed to load, or not probed) is not reported, since
// nothing is known about it. Only `<module>.<function>.promise(...)` on a loaded N/
// module is seen, not a method of a returned object (`Record.save.promise`). Client
// scripts have their own promise support, so only a module positively inferred as a
// server script is checked: a library may be shared with client scripts.
export const noServerPromiseUnsupported = defineRule({
  query: ast("JS_CALL_EXPRESSION", { semantic: true }),
  run(node, { model }) {
    const callee = node.callee;
    if (callee?.kind !== "JS_STATIC_MEMBER_EXPRESSION") return;
    const [inner, member] = callee.children();
    if (member?.text !== "promise") return;
    if (inner?.kind !== "JS_STATIC_MEMBER_EXPRESSION") return;
    const [receiver, fn] = inner.children();
    const module = receiver && moduleOfReceiver(receiver, model);
    if (!module || !fn || !Object.hasOwn(SERVER_PROMISE_MEMBERS, module))
      return;
    const members = SERVER_PROMISE_MEMBERS[module] ?? [];
    if (members.includes(fn.text)) return;
    if (scriptSide(node) !== "server") return;
    const has = members.length
      ? `${module} has .promise only on ${members.join(", ")}`
      : `${module} has no promise members`;
    registerDiagnostic(
      node,
      "error",
      `${inner.text}.promise() throws a TypeError in server scripts: ${has} there. Call ${inner.text}() instead.`,
    );
  },
});
