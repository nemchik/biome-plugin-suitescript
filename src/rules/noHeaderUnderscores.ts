import { ast, registerDiagnostic } from "@biomejs/runtime/plugin";
import { calledObject, calleeText } from "../lib/ast.ts";
import { defineRule } from "../lib/file.ts";
import { requestHeaders } from "../lib/headers.ts";
import { propertyKeyName } from "../lib/options.ts";
import { tracedReceiver } from "../lib/traced-object.ts";

// Oracle: "When you define custom headers, don't include underscores in the name."
// Only an `https` traced to N/https is checked: Node's own has the same name (#390, ADR 0005).
export const noHeaderUnderscores = defineRule({
  query: ast("JS_CALL_EXPRESSION", { semantic: true }),
  run(node, { model }) {
    if (calledObject(node) !== "https") return;
    if (!/^https\.[a-zA-Z]+(\.promise)?$/.test(calleeText(node))) return;
    const named = requestHeaders(node).filter((header) =>
      propertyKeyName(header)?.includes("_"),
    );
    // Traced last, since most calls have none.
    if (named.length === 0 || tracedReceiver(node, model) !== "N/https") return;
    for (const header of named) {
      registerDiagnostic(
        header.children()[0] ?? header,
        "warning",
        "Header names must not contain underscores.",
      );
    }
  },
});
