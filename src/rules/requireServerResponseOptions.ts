import { ast, registerDiagnostic } from "@biomejs/runtime/plugin";
import { calledMember } from "../lib/ast.ts";
import { defineRule } from "../lib/file.ts";
import { definedOptions } from "../lib/required-options.ts";
import { tracedObject } from "../lib/traced-object.ts";

const REQUIRED: Record<string, string[]> = {
  addHeader: ["name", "value"],
  getHeader: ["name"],
  renderPdf: ["xmlString"],
  sendRedirect: ["type", "identifier"],
  setHeader: ["name", "value"],
  write: ["output"],
  writeFile: ["file"],
  writeLine: ["output"],
  writePage: ["pageObject"],
};

// Oracle (ServerResponse method pages): each method lists its required options and
// throws SSS_MISSING_REQD_ARGUMENT without them. The type definitions
// (N/http.d.ts) require the same options. Only calls on the response
// of a Suitelet's `context` (N/http.ServerResponse), with an options object literal and no
// spread or computed key that hides an option, are checked: an object that only has a
// response's name may be another one's (#384, ADR 0005). What `https.get()` returns
// is an N/http.ClientResponse, which has none of these methods in the type definitions
// (unverified).
// `sendRedirect` `parameters` are not checked for a `custparam` prefix: the page says
// they must have one, but an unprefixed parameter reaches the target Suitelet
// (verified, docs/verification/results/redirect-parameter-prefix.md, C-007).
export const requireServerResponseOptions = defineRule({
  query: ast("JS_CALL_EXPRESSION", { semantic: true }),
  run(node, { model }) {
    const method = calledMember(node);
    // Not a member every object has, such as `toString`.
    if (!method || !Object.hasOwn(REQUIRED, method)) return;
    const required = REQUIRED[method];
    const defined = definedOptions(node);
    if (!required || !defined) return;
    const missing = required.filter((name) => !defined.has(name));
    // Traced last, since most calls have the options they need.
    if (missing.length === 0) return;
    const receiver = tracedObject(node.callee?.children()[0], model);
    if (receiver !== "N/http.ServerResponse") return;
    for (const name of missing) {
      registerDiagnostic(
        node,
        "error",
        `${method}() needs the '${name}' option.`,
      );
    }
  },
});
