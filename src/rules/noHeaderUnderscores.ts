import { ast, registerDiagnostic } from "@biomejs/runtime/plugin";
import { calledObject, calleeText } from "../lib/ast.ts";
import { defineRule } from "../lib/file.ts";
import { requestHeaders } from "../lib/headers.ts";
import { propertyKeyName } from "../lib/options.ts";

// Oracle: "When you define custom headers, don't include underscores in the name."
export const noHeaderUnderscores = defineRule({
  query: ast("JS_CALL_EXPRESSION"),
  run(node) {
    if (calledObject(node) !== "https") return;
    if (!/^https\.[a-zA-Z]+(\.promise)?$/.test(calleeText(node))) return;
    for (const header of requestHeaders(node)) {
      const key = header.children()[0];
      if (key && propertyKeyName(header)?.includes("_")) {
        registerDiagnostic(
          key,
          "warning",
          "Header names must not contain underscores.",
        );
      }
    }
  },
});
