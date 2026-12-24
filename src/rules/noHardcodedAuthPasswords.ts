import { ast, registerDiagnostic } from "@biomejs/runtime/plugin";
import { calledObject, calleeText } from "../lib/ast.ts";
import { defineRule } from "../lib/file.ts";
import { optionsObject, propertyValue, stringValue } from "../lib/options.ts";

const PASSWORD_OPTIONS: Record<string, string[]> = {
  changeEmail: ["password"],
  changePassword: ["currentPassword", "newPassword"],
};

// Oracle (SuiteScript security considerations): "Don't hard-code any passwords in
// scripts." and, for N/auth, "Be extremely careful when using the N/auth module to
// change an email or user password. Both the auth.changeEmail(options) and
// auth.changePassword(options) methods allow you to include a plaintext string for
// the password."
// ADR 0013: `error`, at the OWASP skill's level for hardcoded credentials
// (OSCP-006, Critical).
export const noHardcodedAuthPasswords = defineRule({
  query: ast("JS_CALL_EXPRESSION"),
  run(node) {
    if (calledObject(node) !== "auth") return;
    const match = /^auth\.(changePassword|changeEmail)(\.promise)?$/.exec(
      calleeText(node),
    );
    const keys = match?.[1] && PASSWORD_OPTIONS[match[1]];
    const options = optionsObject(node);
    if (!keys || !options) return;
    for (const key of keys) {
      const value = propertyValue(options, key);
      if (value && stringValue(value)) {
        registerDiagnostic(
          value,
          "error",
          `Do not hard-code the ${key} in a script.`,
        );
      }
    }
  },
});
