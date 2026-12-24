import { ast, registerDiagnostic } from "@biomejs/runtime/plugin";
import { calledMember } from "../lib/ast.ts";
import { defineRule } from "../lib/file.ts";
import { optionsObject, propertyValue } from "../lib/options.ts";

const COLUMN_UNSUPPORTED = new Set([
  "CHECKBOX",
  "DATETIME",
  "DATETIMETZ",
  "FILE",
  "HELP",
  "INLINEHTML",
  "LABEL",
  "MULTISELECT",
  "SELECT",
  "RADIO",
]);

// Oracle (serverWidget.FieldType): "The DATETIME field type is not supported with
// addField methods, you must specify DATETIMETZ." The type definitions
// (N/ui/serverWidget.d.ts) have no DATETIME member in FieldType at all (C-004).
// A Suitelet probe (2026.2) shows FieldType.DATETIME exists (value "DATETIME"),
// addField rejects it and a 'datetime' type with SSS_INVALID_TYPE_ARG and accepts
// DATETIMETZ
// (docs/verification/results/serverwidget-options.md); an enum-member gap in
// scripts/typings-gaps.ts keeps noInvalidEnumMember quiet about it. Oracle also
// says "The CHECKBOX, DATETIME, DATETIMETZ, FILE, HELP, INLINEHTML, LABEL,
// MULTISELECT, SELECT, and RADIO field types are not supported with
// List.addColumn(options)"; the probe shows CHECKBOX, DATETIMETZ, SELECT,
// FieldType.DATETIME and 'datetime' throw SSS_INVALID_TYPE_ARG there. Sublist.addField has its own list
// but needs the receiver's type, so it is not checked.
// ADR 0013: `error`, the call throws.
export const noUnsupportedServerWidgetFieldType = defineRule({
  query: ast("JS_CALL_EXPRESSION"),
  run(node) {
    const method = calledMember(node);
    if (method !== "addField" && method !== "addColumn") return;
    const options = optionsObject(node);
    const type = options && propertyValue(options, "type");
    const member = /(^|\.)FieldType\.(\w+)$/.exec(type?.text ?? "")?.[2];
    if (!type || !member) return;
    if (
      (method === "addField" && member === "DATETIME") ||
      (method === "addColumn" && COLUMN_UNSUPPORTED.has(member))
    ) {
      registerDiagnostic(
        type,
        "error",
        method === "addField"
          ? "DATETIME is not supported by addField; use DATETIMETZ."
          : `${member} is not supported by List.addColumn.`,
      );
    }
  },
});
