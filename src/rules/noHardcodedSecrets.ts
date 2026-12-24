import { ast, registerDiagnostic } from "@biomejs/runtime/plugin";
import { storedName } from "../lib/ast.ts";
import { initializerOf } from "../lib/bindings.ts";
import { defineRule } from "../lib/file.ts";
import { unquote } from "../lib/options.ts";

const SECRET_NAMES =
  /^(password|passwd|pwd|secret|api_?key|client_?secret|token_?secret|consumer_?secret)$/i;

// The whole string is the script ID of an API Secret, or the `{...}` placeholder for one.
const SECRET_SCRIPT_ID = /^(custsecret_\w+|\{custsecret_\w+\})$/i;

// Tier 0: docs/adr/0005-guessing-rules-are-in-no-preset.md.
// Oracle: "Don't hard-code any passwords in scripts." The OWASP skill agrees, but
// its `SKILL.md` shows script parameters as the safe place while its
// references/02 says script parameters are not a secret store and points to API
// Secrets. `SKILL.md` outranks the reference; the message follows the reference
// because it is the more precise advice (docs/verification/contradictions.md,
// C-002, not testable). A heuristic on names, so
// no preset includes it; enable it explicitly. Only exact secret-like names with
// a non-empty string literal are flagged (not `passwordId` or `tokenName`).
// The script ID of an API Secret (`custsecret_...`) only names the secret, which the OWASP
// skill's references/02 passes to N/https as `{custsecret_...}`, so it is not flagged.
export const noHardcodedSecrets = defineRule({
  query: ast(
    "JS_VARIABLE_DECLARATOR",
    "JS_PROPERTY_OBJECT_MEMBER",
    "JS_ASSIGNMENT_EXPRESSION",
  ),
  run(node) {
    const name = storedName(node);
    const value =
      node.kind === "JS_VARIABLE_DECLARATOR"
        ? initializerOf(node.id)
        : node.children()[1];
    if (
      name &&
      SECRET_NAMES.test(name) &&
      value?.kind === "JS_STRING_LITERAL_EXPRESSION" &&
      value.text.length > 2 &&
      !SECRET_SCRIPT_ID.test(unquote(value.text))
    ) {
      registerDiagnostic(
        value,
        "error",
        `Do not hard-code '${name}'; use an API Secret (https.createSecureString) instead of source code.`,
      );
    }
  },
});
