import {
  type AnyJsAstNode,
  ast,
  defineRule,
  type JsConditionalExpression,
  type JsIfStatement,
  type JsLogicalExpression,
  registerDiagnostic,
} from "@biomejs/runtime/plugin";
import { fileRoot } from "../lib/ast.ts";
import { sameKindAndText } from "../lib/bindings.ts";
import { V1_NAME } from "../lib/suitescript.ts";
import { untaggedV1Reference } from "../lib/untagged-suitescript1.ts";

// SuiteScript 2.1 only: nlapiXxx functions and nlobjXxx objects are 1.0 leftovers.
// Oracle's upgrade skill lists "Any `nlapi[A-Z]` function call" and "Any
// `nlobj[A-Z]` constructor or instanceof" as Critical, and also "Old getter/setter
// methods" (`.getFieldValue()`, `.setFieldValue()`) and "Old error handling"
// (`e.getCode()`). Only method names that exist in no 2.1 module are flagged, so a
// 2.1 method of the same name on another object is never hit.
//
// The upgrade skill's references/object-mapping.json maps every method of the 34
// nlobj* objects to its 2.1 form (a renamed method, a property, or "(no
// equivalent)"), so a leftover 1.0 call throws a TypeError on the 2.1 object. Of its
// 259 method names, 192 are declared by no 2.1 object in the type definitions (Tier
// 2). Only the names below are flagged: each is 1.0-specific (a LineItem, Matrix,
// Subrecord, SubList, DateTimeValue, Search or field-display term, or an nlobjContext,
// task or response method with no 2.1 namesake). Names an ordinary object or library
// may have stay out (getName, getId, getBody, getUser, setTitle, setLabel, append,
// merge, isDone, addFilter, getColumns and the like), so a project's own helpers are
// not reported. commit() and cancel() are noSubrecordCommit's, which knows the
// object is a subrecord. Verified for a sample of the names
// (docs/verification/results/suitescript-1-methods.md): none of the 1.0 names checked
// exists on a 2.1 Record, Search, SuiteScriptError, N/runtime or serverWidget object.
// ADR 0013: `error`. The skill rates the getters, setters and error methods Medium,
// but calling a method no 2.1 object has throws a TypeError.
//
// Biome's noUndeclaredVariables, which our configs turn on, reports a bare `nlapi*` or
// `nlobj*` name (docs/adr/0018-native-biome-rules-come-first.md), so this rule reports
// one only when it is read from a global object (`window.nlapiLoadRecord`), where Biome
// sees nothing undeclared. A file that is an untagged 1.0 script gets one report,
// noUntaggedSuiteScript1's, and none from this rule (#293).
const GLOBAL_OBJECTS = ["window", "globalThis", "self", "top", "this"];
const V1_METHODS = new Set([
  "getLineItemCount",
  "getLineItemValue",
  "getLineItemValues",
  "getLineItemText",
  "getLineItemField",
  "setLineItemValue",
  "setLineItemValues",
  "insertLineItem",
  "removeLineItem",
  "selectLineItem",
  "selectNewLineItem",
  "commitLineItem",
  "findLineItemValue",
  "getCurrentLineItemValue",
  "getCurrentLineItemValues",
  "setCurrentLineItemValue",
  "getFieldValue",
  "getFieldValues",
  "setFieldValue",
  "setFieldValues",
  "getFieldText",
  "getFieldTexts",
  "setFieldText",
  "setFieldTexts",
  "addSubList",
  "getSubList",
  "insertSubList",
  "addSubTab",
  "getSubTab",
  "insertSubTab",
  // nlobjRecord: subrecords, matrix sublists and time-zone date values.
  "createCurrentLineItemSubrecord",
  "createSubrecord",
  "editCurrentLineItemSubrecord",
  "editSubrecord",
  "viewCurrentLineItemSubrecord",
  "viewLineItemSubrecord",
  "viewSubrecord",
  "removeCurrentLineItemSubrecord",
  "findLineItemMatrixValue",
  "getAllLineItemFields",
  "getAllLineItems",
  "getCurrentLineItemDateTimeValue",
  "getCurrentLineItemMatrixValue",
  "getLineItemDateTimeValue",
  "getLineItemMatrixField",
  "getLineItemMatrixValue",
  "getMatrixCount",
  "getMatrixField",
  "getMatrixValue",
  "setCurrentLineItemDateTimeValue",
  "setCurrentLineItemMatrixValue",
  "setLineItemDateTimeValue",
  "setMatrixValue",
  "getDateTimeValue",
  "setDateTimeValue",
  // nlobjSearch and nlobjSearchResultSet.
  "runSearch",
  "forEachResult",
  "saveSearch",
  "deleteSearch",
  "getSearchType",
  "getFilterExpression",
  "setFilterExpression",
  "setRedirectURLToSearch",
  "setRedirectURLToSearchResults",
  // nlobjField, nlobjSubList, nlobjFieldGroup and nlobjAssistant.
  "setMandatory",
  "setDisplayType",
  "setDisplaySize",
  "setLayoutType",
  "setBreakType",
  "setLinkText",
  "setRichTextHeight",
  "setRichTextWidth",
  "setAmountField",
  "setUniqueField",
  "setShowBorder",
  "setSingleColumn",
  "getAllFieldGroups",
  "getAllSubLists",
  // nlobjContext.
  "getSessionObject",
  "setSessionObject",
  "getExecutionContext",
  "getRoleCenter",
  "getQueueCount",
  // nlobjCSVImport, nlobjDuplicateJobRequest, nlobjJobManager and nlobjResponse.
  "setPrimaryFile",
  "setLinkedFile",
  "setMasterSelectionMode",
  "createJobRequest",
  "setCDNCacheable",
]);
/// nlobjError: only reported on a catch parameter, where the object is the error,
// and not where the call is guarded by a check that the method exists
// (`e.getCode ? e.getCode() : e.message`, `if (typeof e.getCode === "function")`,
// `e.getCode && e.getCode()`): a 2.1 error has no such method, so the guarded
// call never runs and cannot throw. A check of any of these methods guards the
// others, since only a 1.0 error has them.
const V1_ERROR_METHODS = new Set([
  "getCode",
  "getDetails",
  "getStackTrace",
  "getInternalId",
  "getUserEvent",
]);

/** What a node uses from SuiteScript 1.0, as the message to report; undefined for nothing. */
function v1Use(node: AnyJsAstNode): string | undefined {
  if (node.kind === "JS_STATIC_MEMBER_EXPRESSION") {
    const [object, member] = node.children();
    return object &&
      member &&
      GLOBAL_OBJECTS.includes(object.text) &&
      V1_NAME.test(member.text)
      ? `'${member.text}' is SuiteScript 1.0; use the SuiteScript 2.1 N/ modules.`
      : undefined;
  }
  if (node.kind !== "JS_CALL_EXPRESSION") return undefined;
  const callee = node.callee;
  if (callee?.kind !== "JS_STATIC_MEMBER_EXPRESSION") return undefined;
  const [object, member] = callee.children();
  if (!object || !member) return undefined;
  if (V1_METHODS.has(member.text))
    return `'${member.text}()' is a SuiteScript 1.0 method; use the SuiteScript 2.1 equivalent.`;
  if (
    V1_ERROR_METHODS.has(member.text) &&
    isCatchParameter(node, object.text) &&
    !isFeatureChecked(node, object.text, V1_ERROR_METHODS)
  )
    return `'${member.text}()' is SuiteScript 1.0; in 2.1 the error exposes a property.`;
  return undefined;
}

export const noSuiteScript1Api = defineRule({
  query: ast("JS_STATIC_MEMBER_EXPRESSION", "JS_CALL_EXPRESSION"),
  run(node) {
    const message = v1Use(node);
    if (message && !untaggedV1Reference(fileRoot(node)))
      registerDiagnostic(node, "error", message);
  },
});

function isCatchParameter(
  node: { ancestors(): Iterable<{ kind: string; text: string }> },
  name: string,
): boolean {
  for (const ancestor of node.ancestors()) {
    if (ancestor.kind === "JS_CATCH_CLAUSE") {
      return new RegExp(`^catch\\s*\\(\\s*${name}\\b`).test(ancestor.text);
    }
  }
  return false;
}

/**
 * Whether `node` only runs after a check that `<object>.<one of methods>` exists:
 * it sits in the consequent of an `if` or `?:`, or the right of an `&&`, whose
 * test reads that member.
 */
function isFeatureChecked(
  node: AnyJsAstNode,
  object: string,
  methods: ReadonlySet<string>,
): boolean {
  const escaped = object.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const check = new RegExp(
    `(^|[^\\w$.])${escaped}\\.(${[...methods].join("|")})\\b`,
  );
  let child: AnyJsAstNode = node;
  for (const ancestor of node.ancestors()) {
    let test: AnyJsAstNode | undefined;
    if (ancestor.kind === "JS_CONDITIONAL_EXPRESSION") {
      const conditional = ancestor as JsConditionalExpression;
      if (sameKindAndText(child, conditional.consequent))
        test = conditional.test;
    } else if (ancestor.kind === "JS_IF_STATEMENT") {
      const statement = ancestor as JsIfStatement;
      if (sameKindAndText(child, statement.consequent)) test = statement.test;
    } else if (ancestor.kind === "JS_LOGICAL_EXPRESSION") {
      const logical = ancestor as JsLogicalExpression;
      if (
        logical.operatorToken === "&&" &&
        sameKindAndText(child, logical.right)
      )
        test = logical.left;
    }
    if (test && check.test(test.text)) return true;
    child = ancestor;
  }
  return false;
}
