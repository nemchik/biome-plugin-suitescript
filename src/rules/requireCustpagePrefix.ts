import {
  type AnyJsAstNode,
  ast,
  registerDiagnostic,
  type SemanticModel,
} from "@biomejs/runtime/plugin";
import { calledMember, calleeText } from "../lib/ast.ts";
import { bareValue, isGivenOnce } from "../lib/bindings.ts";
import { classify } from "../lib/classify.ts";
import { defineRule } from "../lib/file.ts";
import {
  objectMembers,
  optionsObject,
  propertyKeyName,
  propertyValue,
} from "../lib/options.ts";
import { pathRead } from "../lib/parameter-read.ts";
import {
  isOwnObject,
  isSuiteScriptSource,
  tracedObject,
} from "../lib/traced-object.ts";

// Receiver `context.form` (or `scriptContext.form`) is the form of the page being
// loaded, an existing NetSuite page. Forms made with serverWidget.createForm are
// standalone pages, and Oracle's own samples use unprefixed ids on them.
// A `.form` may be one of those too, or any object's (#390). NetSuite gives only these scripts the
// form of an existing page, so a file of another script type is not checked. In SuiteScript of no
// known type, such as a library, the form may come from one of them, so it is (ADR 0005).
const SCRIPTS = ["UserEventScript", "WorkflowActionScript"];
const ADDERS =
  /\.form\.(addField|addButton|addSublist|addTab|addSubtab|addCredentialField|addSecretKeyField)$/;

/**
 * Whether `node` reads `form` from an object literal that holds what `createForm()` returns:
 * `page.form`, of `const page = { form: serverWidget.createForm() }`. Only for a file of no known
 * script type: `tracedObject` gives a user event's `context.form` the same type.
 */
function isMadeForm(
  node: AnyJsAstNode | undefined,
  model: SemanticModel,
): boolean {
  const read = pathRead(node, model, bareValue);
  if (
    read?.start.kind !== "JS_OBJECT_EXPRESSION" ||
    read.path.length !== 1 ||
    !read.through.every(({ binding }) => isGivenOnce(binding, model))
  )
    return false;
  const shorthand = objectMembers(read.start).find(
    (member) =>
      member.kind === "JS_SHORTHAND_PROPERTY_OBJECT_MEMBER" &&
      propertyKeyName(member) === "form",
  );
  const form = propertyValue(read.start, "form") ?? shorthand?.children()[0];
  return tracedObject(form, model, true) === "N/ui/serverWidget.Form";
}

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
    const { impliedTypes, scriptTypes } = classify(node);
    // The file's entry points also give the type of a helper beside the `define`.
    const types = scriptTypes ?? impliedTypes;
    // Mixed entry points give an empty list: no known type.
    const known = !!types?.length;
    if (known && !types.some(({ name }) => SCRIPTS.includes(name))) return;
    if (!known && !isSuiteScriptSource(node)) return;
    const form = node.callee?.children()[0];
    if (isOwnObject(form, model) || (!known && isMadeForm(form, model))) return;
    registerDiagnostic(
      id,
      "error",
      "The id of a UI object added to an existing page must start with 'custpage'.",
    );
  },
});
