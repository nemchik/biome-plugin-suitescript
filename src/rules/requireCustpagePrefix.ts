import { ast, registerDiagnostic } from "@biomejs/runtime/plugin";
import { calledMember, calleeText } from "../lib/ast.ts";
import { classify } from "../lib/classify.ts";
import { defineRule } from "../lib/file.ts";
import { optionsObject, propertyValue } from "../lib/options.ts";
import { isOwnObject } from "../lib/traced-object.ts";

// Receiver `context.form` (or `scriptContext.form`) is the form of the page being
// loaded, an existing NetSuite page. Forms made with serverWidget.createForm are
// standalone pages, and Oracle's own samples use unprefixed ids on them.
// A `.form` may be one of those too, or any object's (#390). NetSuite gives only these scripts the
// form of an existing page, so only they are checked, helper functions included.
const SCRIPTS = ["UserEventScript", "WorkflowActionScript"];
const ADDERS =
  /\.form\.(addField|addButton|addSublist|addTab|addSubtab|addCredentialField|addSecretKeyField)$/;

// Oracle (N/ui/serverWidget): "When you add a UI object to an existing NetSuite
// page, to minimize the occurrence of field/object name conflicts, the internal ID
// that references the object must be prefixed with custpage." Only a string
// literal `id` is checked.
// ADR 0013: `error`, verified for every adder here: on a record form in beforeLoad
// an unprefixed id throws SSS_INVALID_FORM_ELEMENT_NAME (addSecretKeyField throws a
// generic NLUserError instead), while createForm accepts it
// (docs/verification/results/custpage-prefix.md; addSublist, addSubtab,
// addCredentialField and addSecretKeyField in create mode only).
export const requireCustpagePrefix = defineRule({
  query: ast("JS_CALL_EXPRESSION", { semantic: true }),
  run(node, { model }) {
    if (!calledMember(node)?.startsWith("add")) return;
    if (!ADDERS.test(calleeText(node))) return;
    const options = optionsObject(node);
    const id = options && propertyValue(options, "id");
    if (
      id?.kind !== "JS_STRING_LITERAL_EXPRESSION" ||
      /^['"]custpage/.test(id.text)
    )
      return;
    const types = classify(node).scriptTypes;
    if (!types?.some(({ name }) => SCRIPTS.includes(name))) return;
    if (isOwnObject(node.callee?.children()[0], model)) return;
    registerDiagnostic(
      id,
      "error",
      "The id of a UI object added to an existing page must start with 'custpage'.",
    );
  },
});
