import type { AnyJsAstNode } from "@biomejs/runtime/plugin";
import { ast, registerDiagnostic } from "@biomejs/runtime/plugin";
import {
  assignedProperty,
  descendants,
  isAnyFunction,
  oneLine,
} from "../lib/ast.ts";
import { defineRule } from "../lib/file.ts";

// Tier 3, Oracle help, Form.clientScriptModulePath (section_4625445350): PROPERTY_VALUE_CONFLICT,
// "You attempted to set this value when the Form.clientScriptFileId property value has already
// been specified." Form.clientScriptFileId (section_4340375753) says the same the other way
// round. That setting both throws, in either order, is unverified: the probe that tried could not
// set either one (docs/verification/results/serverwidget-client-script-conflict.md).
export const noConflictingClientScriptProps = defineRule({
  query: ast("JS_ASSIGNMENT_EXPRESSION"),
  run(node) {
    if (assignedProperty(node) !== "clientScriptModulePath") return;
    const object = node.children()[0]?.children()[0];
    if (!object) return;
    const scope: AnyJsAstNode | undefined = node
      .ancestors()
      .find(isAnyFunction);
    if (!scope) return;
    const conflict = [...descendants(scope)].some(
      (n) =>
        assignedProperty(n) === "clientScriptFileId" &&
        n.children()[0]?.children()[0]?.text === object.text,
    );
    if (conflict) {
      registerDiagnostic(
        node,
        "error",
        `Set either clientScriptFileId or clientScriptModulePath on ${oneLine(object)}, not both.`,
      );
    }
  },
});
