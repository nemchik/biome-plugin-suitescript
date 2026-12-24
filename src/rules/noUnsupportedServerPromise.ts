import { ast, registerDiagnostic } from "@biomejs/runtime/plugin";
import { oneLine } from "../lib/ast.ts";
import { classify } from "../lib/classify.ts";
import { defineRule } from "../lib/file.ts";
import { moduleOfReceiver } from "../lib/module-calls.ts";
import { SERVER_PROMISE_MEMBERS } from "../lib/server-promise-members.ts";

// Tier 3 (Oracle help, "Promises in SuiteScript 2.1 Server Scripts", subsect_24165317531,
// under "Differences Between SuiteScript 2.0 and SuiteScript 2.1"): "You can use the async
// and await keywords with supported APIs in the following modules: N/dataStore Module,
// N/http Module, N/https Module, N/llm Module, N/query Module, N/search Module,
// N/transaction Module" and "Note: Server-side Promise support is limited to these
// modules. Using Promises with unsupported module APIs results in an error."
// Verified (2026.2, C-043): Oracle's list is wrong for most modules, and the platform
// decides by whether the member exists. The server's own list of the module-level
// functions that carry `.promise` (docs/verification/results/server-promise-members.md,
// kept in src/lib/server-promise-members.ts) is complete for module-level functions
// (prototype chain walked, every member the type definitions declare read directly)
// and identical in a RESTlet, a Suitelet (server-promise-members-suitelet.md), a
// Scheduled script (server-promise-members-scheduled.md) and a Map/Reduce script
// (server-promise-members-mapreduce.md). The other server script types (User Event,
// Workflow Action, Mass Update, plug-ins and the rest) were not run: C-043 records the
// maintainer's accepted extrapolation (unverified) to them, and the rule still reports there. The
// list has 21 modules with promise members, 15 of them not on Oracle's list, and none
// on the module-level functions of `N/dataStore` (`getCollection`, `getDatastore`),
// which is; methods of the objects those return were not read. The type definitions declare
// `https.createSecretKey.promise` and `https.createSecureString.promise`, which the
// server lacks (C-049), so they are reported like any missing member. Every unlisted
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
// module is seen, not a method of a returned object (`Record.save.promise`, a
// `dataStore` collection's methods): module-level functions only; object methods are
// unverified and not reported. Client
// scripts have their own promise support, so only a module positively inferred as a
// server script is checked: a library may be shared with client scripts.
export const noUnsupportedServerPromise = defineRule({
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
    if (classify(node).side !== "server") return;
    const name = oneLine(inner);
    const membersText = members.length
      ? `${module} has module-level .promise only on ${members.join(", ")}`
      : `${module} has no module-level promise members`;
    registerDiagnostic(
      node,
      "error",
      `${name}.promise() throws a TypeError in server scripts: ${membersText} there. Call ${name}() instead.`,
    );
  },
});
