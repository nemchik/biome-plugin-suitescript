import { ast, registerDiagnostic } from "@biomejs/runtime/plugin";
import { calledMember, calleeText } from "../lib/ast.ts";
import { defineRule } from "../lib/file.ts";
import { definedOptions } from "../lib/required-options.ts";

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
// (N/http.d.ts) require the same options. Only calls on a receiver named
// like a response, with an options object literal and no spread, are checked.
// `sendRedirect` `parameters` are not checked for a `custparam` prefix: the page says
// they must have one, but an unprefixed parameter reaches the target Suitelet
// (verified, docs/verification/results/redirect-parameter-prefix.md, C-007).
export const requireServerResponseOptions = defineRule({
  query: ast("JS_CALL_EXPRESSION"),
  run(node) {
    const method = calledMember(node);
    // Not a member every object has, such as `toString`.
    if (!method || !Object.hasOwn(REQUIRED, method)) return;
    const required = REQUIRED[method];
    if (!required || !/response\.\w+$/i.test(calleeText(node))) return;
    const defined = definedOptions(node);
    if (!defined) return;
    for (const name of required) {
      if (!defined.has(name)) {
        registerDiagnostic(
          node,
          "error",
          `${method}() needs the '${name}' option.`,
        );
      }
    }
  },
});
