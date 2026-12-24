import { ast, registerDiagnostic } from "@biomejs/runtime/plugin";
import { assignedProperty } from "../lib/ast.ts";
import { defineRule } from "../lib/file.ts";
import { propertyKeyName } from "../lib/options.ts";

// Tier 0: docs/adr/0005-guessing-rules-are-in-no-preset.md.
// Oracle's OWASP skill: uploads are stored in restricted folders and
// `isOnline: false // Not publicly accessible by default`; its bad example sets
// `fileObj.isOnline = true; // Publicly accessible!`. LOW CONFIDENCE, so no preset
// includes it: public assets legitimately set isOnline.
export const noPublicFileUpload = defineRule({
  query: ast("JS_PROPERTY_OBJECT_MEMBER", "JS_ASSIGNMENT_EXPRESSION"),
  run(node) {
    const name =
      node.kind === "JS_ASSIGNMENT_EXPRESSION"
        ? assignedProperty(node)
        : propertyKeyName(node);
    const value = node.children()[1];
    if (name === "isOnline" && value?.text === "true") {
      registerDiagnostic(
        value,
        "warning",
        "isOnline: true makes the file publicly accessible.",
      );
    }
  },
});
