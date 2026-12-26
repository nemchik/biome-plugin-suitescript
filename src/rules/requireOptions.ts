import { ast, registerDiagnostic } from "@biomejs/runtime/plugin";
import { defineRule } from "../lib/file.ts";
import { moduleCall } from "../lib/module-calls.ts";
import { definedOptions } from "../lib/required-options.ts";

// The type definitions (Tier 2) say which options each module-level function
// requires. Leaving one out throws, verified in a RESTlet for
// https.requestSuitelet without scriptId or deploymentId
// (docs/verification/results/https-request-suitelet.md), crypto.createHmac without key
// (crypto-hmac-algorithms.md), and, with an empty options object, action.execute (the error
// names recordType), documentCapture.documentToText and documentToStructure (file) and
// machineTranslation.translate (targetLanguage) (server-promises-other-modules.md), https.get
// and http.get without url (https-plain-http-url.md), and, with one option left out at a time,
// record.load, search.create, search.lookupFields and every function of N/format, N/render and
// N/url with a required option (require-options-missing.md). The error is SSS_MISSING_REQD_ARGUMENT, but another one for
// render.xmlToPdf and the functions of N/url. One exception: url.format works without `params`,
// which the type definitions and Oracle's page require (C-056), so REQUIREMENT_GAPS in
// scripts/typings-gaps.ts takes it out of the data. For every other function and option it is
// unverified, inferred from those pages; the source is Oracle's method pages, which list the
// error (record.load, section_4267258486, for one).
// The receiver is resolved from the
// define() or import binding, so `record.load` is checked only when `record` is
// N/record. Only an options object literal without a spread or a computed
// key that hides an option is checked, and a function with several call shapes passes
// when any shape is satisfied.
export const requireOptions = defineRule({
  query: ast("JS_CALL_EXPRESSION", { semantic: true }),
  run(node, { model }) {
    const call = moduleCall(node, model);
    if (!call || call.alternatives === 0) return;
    const defined = definedOptions(node);
    if (!defined) return;
    const missing = call.alternatives
      .map(([required]) => required.filter((name) => !defined.has(name)))
      .sort((a, b) => a.length - b.length)[0];
    for (const name of missing ?? []) {
      registerDiagnostic(
        node,
        "error",
        `${call.callee}() needs the '${name}' option.`,
      );
    }
  },
});
