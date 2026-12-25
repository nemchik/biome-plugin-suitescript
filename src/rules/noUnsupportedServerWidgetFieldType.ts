import { ast, registerDiagnostic } from "@biomejs/runtime/plugin";
import { calledMember } from "../lib/ast.ts";
import { defineRule } from "../lib/file.ts";
import { optionsObject, propertyValue } from "../lib/options.ts";
import { isOwnObject, tracedObject } from "../lib/traced-object.ts";

const FIELD_TYPE = "N/ui/serverWidget.FieldType";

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
// Only a type traced to N/ui/serverWidget's own FieldType is checked, and not on one of the
// project's own objects, such as a grid that has an addColumn too (#390, ADR 0005). Whose object a
// helper function's parameter is, the enum tells.
// ADR 0013: `error`, the call throws.
export const noUnsupportedServerWidgetFieldType = defineRule({
  query: ast("JS_CALL_EXPRESSION", { semantic: true }),
  run(node, { model }) {
    const method = calledMember(node);
    if (method !== "addField" && method !== "addColumn") return;
    const options = optionsObject(node);
    const type = options && propertyValue(options, "type");
    if (type?.kind !== "JS_STATIC_MEMBER_EXPRESSION") return;
    const member = /(^|\.)FieldType\.(\w+)$/.exec(type.text)?.[2];
    if (!member) return;
    const unsupported =
      method === "addField"
        ? member === "DATETIME"
        : COLUMN_UNSUPPORTED.has(member);
    // Traced last, since most types are supported.
    if (!unsupported || tracedObject(type.object, model, true) !== FIELD_TYPE)
      return;
    if (isOwnObject(node.callee?.children()[0], model)) return;
    registerDiagnostic(
      type,
      "error",
      method === "addField"
        ? "DATETIME is not supported by addField; use DATETIMETZ."
        : `${member} is not supported by List.addColumn.`,
    );
  },
});
