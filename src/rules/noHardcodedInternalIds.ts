import {
  type AnyJsAstNode,
  ast,
  registerDiagnostic,
} from "@biomejs/runtime/plugin";
import { defineRule } from "../lib/file.ts";
import { moduleCall } from "../lib/module-calls.ts";
import { callArguments, optionsObject, propertyValue } from "../lib/options.ts";
import { tracedReceiver } from "../lib/traced-object.ts";

/** Module function -> the option holding the id, and what to use instead. */
const LOADERS: Record<string, { option: string; instead: string }> = {
  "N/file.load": {
    instead: "a File Cabinet path or a script parameter",
    option: "id",
  },
  "N/record.load": {
    instead: "a script parameter or an id from the context",
    option: "id",
  },
  "N/render.mergeEmail": {
    instead: "a script parameter",
    option: "templateId",
  },
  "N/search.load": {
    instead:
      "the saved search's script id (customsearch_...) or a script parameter",
    option: "id",
  },
};

/** A non-negative integer written as a number or a string of digits. */
function isNumericId(node: AnyJsAstNode | undefined): boolean {
  if (node?.kind === "JS_NUMBER_LITERAL_EXPRESSION") {
    return /^\d+$/.test(node.text);
  }
  if (node?.kind === "JS_STRING_LITERAL_EXPRESSION") {
    return /^['"]\d+['"]$/.test(node.text);
  }
  return false;
}

// Tier 1, Oracle's OWASP skill, `references/05-security-misconfiguration.md`, section 9
// ("Hardcoded URLs and Environment-Specific Values"): "URLs, account IDs, and
// environment-specific values hardcoded in scripts can break deployments when moving
// between sandbox and production", and its checklist: "URLs and environment values
// come from script parameters, not hardcoded strings." A record's internal id is such
// a value: records created after a sandbox refresh, or in another account, get other ids.
//
// The script works in the account it was written for, so `warn`; Oracle lists it as a
// checklist item, so `recommended` (docs/rule-priority.md). Only a non-negative
// integer literal (or a string of digits) passed as the id of N/search `load`,
// N/record `load`, N/file `load` (options or positional), N/render `mergeEmail`'s
// `templateId` and the `setTemplateById` of a renderer traced to N/render's `create()` (an
// object of the project's can have a method of that name: #390, ADR 0005) is reported. Negative ids
// are system records, the same in every account. A constant holding the id is not
// followed. `setTemplateByScriptId` (the type definitions, Tier 2) and a saved search's
// script id are the account-independent forms.
export const noHardcodedInternalIds = defineRule({
  query: ast("JS_CALL_EXPRESSION", { semantic: true }),
  run(node, { model }) {
    const callee = node.callee;
    if (
      callee?.kind === "JS_STATIC_MEMBER_EXPRESSION" &&
      callee.member?.text === "setTemplateById"
    ) {
      const options = optionsObject(node);
      const value = options && propertyValue(options, "id");
      if (
        isNumericId(value) &&
        tracedReceiver(node, model) === "N/render.TemplateRenderer"
      ) {
        report(
          value,
          "setTemplateById()",
          "setTemplateByScriptId() or a script parameter",
        );
      }
      return;
    }
    const call = moduleCall(node, model);
    if (!call) return;
    const loader = LOADERS[`${call.module}.${call.fn}`];
    if (!loader) return;
    const options = optionsObject(node);
    const value = options
      ? propertyValue(options, loader.option)
      : call.module === "N/file"
        ? callArguments(node)[0]
        : undefined;
    if (isNumericId(value)) {
      report(value, `${call.callee}()`, loader.instead);
    }
  },
});

function report(
  node: AnyJsAstNode | undefined,
  callee: string,
  instead: string,
): void {
  if (!node) return;
  registerDiagnostic(
    node,
    "warning",
    `Hard-coded internal id passed to ${callee}; the record may have another id in another account or sandbox, so use ${instead}.`,
  );
}
