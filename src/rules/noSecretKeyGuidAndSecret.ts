import { ast, registerDiagnostic } from "@biomejs/runtime/plugin";
import { calledFunction, calleeText } from "../lib/ast.ts";
import { defineRule } from "../lib/file.ts";
import { definedOptions } from "../lib/required-options.ts";
import { tracedReceiver } from "../lib/traced-object.ts";

const WITH_SECRET_KEYS = ["N/crypto", "N/https"];

// Oracle (https.createSecretKey): "You cannot use both the options.guid parameter
// and secret parameter in combination." The type definitions (N/https.d.ts) carry
// the same comment and make both options optional. C-006 is verified (2026.2, sandbox):
// `guid` and `secret` together throw MUTUALLY_EXCLUSIVE_ARGUMENTS
// (docs/verification/results/crypto-api-secret.md), so the call cannot run: `error`
// under ADR 0013. `crypto.createSecretKey` throws the same for both together (same
// page), so it is reported too. Only a call traced to one of the two modules is checked: an
// object of the project's can have the same name (#390, ADR 0005).
export const noSecretKeyGuidAndSecret = defineRule({
  query: ast("JS_CALL_EXPRESSION", { semantic: true }),
  run(node, { model }) {
    if (calledFunction(node) !== "createSecretKey") return;
    if (!/^(https|crypto)\.createSecretKey(\.promise)?$/.test(calleeText(node)))
      return;
    const defined = definedOptions(node);
    if (!defined?.has("guid") || !defined.has("secret")) return;
    if (!WITH_SECRET_KEYS.includes(tracedReceiver(node, model) ?? "")) return;
    registerDiagnostic(
      node,
      "error",
      "Pass createSecretKey() either 'guid' or 'secret', not both.",
    );
  },
});
