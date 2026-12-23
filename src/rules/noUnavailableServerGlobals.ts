import { ast, defineRule, registerDiagnostic } from "@biomejs/runtime/plugin";
import { classify } from "../lib/classify.ts";
import { isCheckedGlobal } from "../lib/global-checks.ts";
import { moduleOfGlobal } from "../lib/module-globals.ts";

// Each browser or Node global a server script lacks, mapped to the `N/` module that
// replaces it on the server, or to "" when none does. Verified (2026.2): these are all the
// names missing in a 2.1 RESTlet and a 2.1 Suitelet
// (docs/verification/results/server-globals-browser-node.md,
// server-globals-browser-node-suitelet.md); test/probes.test.ts keeps the list equal to
// the recorded one. The other server script types are untested: that they lack the same
// names is unverified. Using a missing name throws a ReferenceError, verified for
// `console` and `fetch` (server-console.md, server-alert-call.md) and inferred for the rest.
// `alert`, `confirm`, `prompt` and `print` exist and do not throw, so they are not listed.
//
// `console` is also Tier 1 (SAFE guide, quick-reference.md, pitfall 107): "Use
// `log.debug()` only for server-side scripts", with `console.log()` for client scripts.
const MISSING_GLOBALS = new Map([
  ["AbortController", ""],
  ["AbortSignal", ""],
  ["Audio", ""],
  ["Blob", ""],
  ["BroadcastChannel", ""],
  ["Buffer", "N/encode"],
  ["CSS", ""],
  ["CompressionStream", ""],
  ["Crypto", ""],
  ["CryptoKey", ""],
  ["CustomEvent", ""],
  ["DOMException", ""],
  ["DOMParser", "N/xml"],
  ["DecompressionStream", ""],
  ["Document", ""],
  ["DocumentFragment", ""],
  ["Element", ""],
  ["Event", ""],
  ["EventSource", ""],
  ["EventTarget", ""],
  ["File", ""],
  ["FileList", ""],
  ["FileReader", ""],
  ["FormData", ""],
  ["HTMLElement", ""],
  ["Headers", ""],
  ["Image", ""],
  ["IntersectionObserver", ""],
  ["MessageChannel", ""],
  ["MessageEvent", ""],
  ["MessagePort", ""],
  ["MutationObserver", ""],
  ["Node", ""],
  ["NodeList", ""],
  ["Notification", ""],
  ["Option", ""],
  ["PerformanceObserver", ""],
  ["ReadableStream", ""],
  ["Request", ""],
  ["ResizeObserver", ""],
  ["Response", ""],
  ["SharedWorker", ""],
  ["SubtleCrypto", ""],
  ["TextDecoder", "N/encode"],
  ["TextDecoderStream", ""],
  ["TextEncoder", "N/encode"],
  ["TextEncoderStream", ""],
  ["TransformStream", ""],
  ["URL", ""],
  ["URLPattern", ""],
  ["URLSearchParams", ""],
  ["WebAssembly", ""],
  ["WebSocket", ""],
  ["Worker", ""],
  ["WritableStream", ""],
  ["XMLHttpRequest", "N/https"],
  ["XMLSerializer", "N/xml"],
  ["XPathEvaluator", ""],
  ["XPathResult", ""],
  ["XSLTProcessor", ""],
  ["__dirname", ""],
  ["__filename", ""],
  ["addEventListener", ""],
  ["atob", "N/encode"],
  ["blur", ""],
  ["btoa", "N/encode"],
  ["caches", ""],
  ["cancelAnimationFrame", ""],
  ["cancelIdleCallback", ""],
  ["clearImmediate", ""],
  ["clearInterval", "N/task"],
  ["clearTimeout", "N/task"],
  ["close", ""],
  ["console", "N/log"],
  ["cookieStore", ""],
  ["createImageBitmap", ""],
  ["crypto", "N/crypto or N/crypto/random"],
  ["customElements", ""],
  ["devicePixelRatio", ""],
  ["dispatchEvent", ""],
  ["document", ""],
  ["event", ""],
  ["exports", ""],
  ["fetch", "N/https"],
  ["focus", ""],
  ["frames", ""],
  ["getComputedStyle", ""],
  ["getSelection", ""],
  ["global", ""],
  ["history", ""],
  ["indexedDB", ""],
  ["innerHeight", ""],
  ["innerWidth", ""],
  ["localStorage", ""],
  ["location", ""],
  ["matchMedia", ""],
  ["module", ""],
  ["name", ""],
  ["navigator", ""],
  ["open", ""],
  ["opener", ""],
  ["origin", ""],
  ["parent", ""],
  ["performance", ""],
  ["postMessage", ""],
  ["process", ""],
  ["queueMicrotask", ""],
  ["removeEventListener", ""],
  ["reportError", ""],
  ["requestAnimationFrame", ""],
  ["requestIdleCallback", ""],
  ["screen", ""],
  ["scrollBy", ""],
  ["scrollTo", ""],
  ["self", ""],
  ["sessionStorage", ""],
  ["setImmediate", ""],
  ["setInterval", "N/task"],
  ["setTimeout", "N/task"],
  ["stop", ""],
  ["structuredClone", ""],
  ["top", ""],
  ["window", ""],
]);

// The parents of a name that is read as a value; any other is a TypeScript type.
const VALUE_PARENTS = new Set([
  "JS_IDENTIFIER_EXPRESSION",
  "JS_SHORTHAND_PROPERTY_OBJECT_MEMBER",
]);

// Server scripts run outside a browser, but TypeScript's DOM library lets these names
// compile. Only a module known to be a server script is checked: a library may be shared
// with client scripts, where the names are correct. Left alone: a name the file declares
// or assigns, code a server never reaches because it first checks that one of these globals
// exists (src/lib/global-checks.ts) and N/crypto's members, which are noMissingModules' to
// report.
export const noUnavailableServerGlobals = defineRule({
  query: ast("JS_REFERENCE_IDENTIFIER", { semantic: true }),
  run(node, { model }) {
    const name = node.text;
    const replacement = MISSING_GLOBALS.get(name);
    if (replacement === undefined || model.binding(node)) return;
    if (!VALUE_PARENTS.has(node.parent?.kind ?? "")) return;
    if (classify(node).side !== "server") return;
    if (moduleOfGlobal(node, model)) return;
    const assigned = new Set(
      [...model.allGlobalReferences(), ...model.allUnresolvedReferences()]
        .map((reference) => reference.syntax())
        .filter((target) => target.kind === "JS_IDENTIFIER_ASSIGNMENT")
        .map((target) => target.text),
    );
    if (assigned.has(name)) return;
    const isMissing = (global: string) =>
      MISSING_GLOBALS.has(global) && !assigned.has(global);
    if (isCheckedGlobal(node, isMissing, model)) return;
    const hint = replacement ? `; use ${replacement} instead` : "";
    registerDiagnostic(
      node,
      "error",
      `'${name}' does not exist in server scripts${hint}.`,
    );
  },
});
