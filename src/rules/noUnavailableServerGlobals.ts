import { ast, defineRule, registerDiagnostic } from "@biomejs/runtime/plugin";
import { classify } from "../lib/classify.ts";

// Each global mapped to the `N/` module that replaces it on the server, or to "" when
// none does. The names after `alert` are undefined in a 2.1 RESTlet at 2026.2
// (docs/verification/results/server-globals.md); `globalThis` is defined there, so it is
// not listed.
const BROWSER_GLOBALS = new Map([
  ["document", ""],
  ["window", ""],
  ["localStorage", ""],
  ["sessionStorage", ""],
  ["XMLHttpRequest", "N/https"],
  ["alert", ""],
  ["navigator", ""],
  ["URLSearchParams", ""],
  ["fetch", "N/https"],
  ["atob", "N/encode"],
  ["btoa", "N/encode"],
  ["Buffer", "N/encode"],
  ["TextDecoder", "N/encode"],
  ["TextEncoder", "N/encode"],
  ["DOMParser", "N/xml"],
  ["XMLSerializer", "N/xml"],
  ["setTimeout", "N/task"],
  ["setInterval", "N/task"],
  ["clearTimeout", "N/task"],
  ["clearInterval", "N/task"],
  ["queueMicrotask", ""],
  ["structuredClone", ""],
  ["URL", ""],
]);

// Server scripts run outside a browser, but TypeScript's DOM library lets
// these names compile. Locals that reuse a name resolve to a binding and are left alone.
export const noUnavailableServerGlobals = defineRule({
  query: ast("JS_REFERENCE_IDENTIFIER", { semantic: true }),
  run(node, { model }) {
    const replacement = BROWSER_GLOBALS.get(node.text);
    if (replacement === undefined || model.binding(node)) return;
    if (classify(node).side !== "server") return;
    const hint = replacement ? `; use ${replacement} instead` : "";
    registerDiagnostic(
      node,
      "error",
      `'${node.text}' does not exist in server scripts${hint}.`,
    );
  },
});
