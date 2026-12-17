import {
  type AnyJsAstNode,
  ast,
  defineRule,
  registerDiagnostic,
} from "@biomejs/runtime/plugin";
import { constInitializer, resolveConst, unwrap } from "../lib/bindings.ts";
import { moduleOfReceiver } from "../lib/module-calls.ts";
import { objectMembers, optionsObject, propertyValue } from "../lib/options.ts";

const KEYED = ["createCipher", "createDecipher", "createHmac"];
/** A string literal or an untagged template literal. */
const isString = (node: AnyJsAstNode | undefined): boolean =>
  node?.kind === "JS_STRING_LITERAL_EXPRESSION" ||
  (node?.kind === "JS_TEMPLATE_EXPRESSION" && node.text.startsWith("`"));

// Oracle's OWASP skill (SKILL.md, OSCP-027 "Hardcoded Encryption Keys", Critical):
// "Encryption keys embedded in source code provide no protection. Anyone with
// repository access can decrypt the data." Its BAD sample passes
// `key: 'SuperSecretKey2024!'` to `crypto.createCipher`, and
// references/06-cryptography-data-protection.md marks `key: key // String keys are
// insecure` and says "Never hardcode cryptographic keys". Critical is `error` under
// ADR 0013 (docs/rule-priority.md, "Severity and presets"), so it is in `recommended`:
// a string is never the secret key the skill asks for, so the rule does not guess.
// The type definitions (Tier 2, N/crypto.d.ts) type `key` as `SecretKey` for all
// three calls. Verified (2026.2, sandbox): the runtime refuses a string key in all three
// with UNEXPECTED_ERROR at the call (docs/verification/results/crypto-hmac-algorithms.md),
// even a 32-character string that works as a secret's value
// (docs/verification/results/crypto-api-secret.md), so the code cannot run either.
// Only a string or template literal, directly or through a `const`, is reported.
export const noStringCryptoKey = defineRule({
  query: ast("JS_CALL_EXPRESSION", { semantic: true }),
  run(node, { model }) {
    const callee = node.callee;
    if (callee?.kind !== "JS_STATIC_MEMBER_EXPRESSION") return;
    const [receiver, member] = callee.children();
    if (!receiver || !member || !KEYED.includes(member.text)) return;
    if (moduleOfReceiver(receiver, model) !== "N/crypto") return;
    const options = optionsObject(node);
    if (!options) return;

    let key = propertyValue(options, "key");
    if (!key) {
      const shorthand = objectMembers(options).find(
        (m) =>
          m.kind === "JS_SHORTHAND_PROPERTY_OBJECT_MEMBER" && m.text === "key",
      );
      const reference = shorthand?.children()[0];
      key =
        reference?.kind === "JS_REFERENCE_IDENTIFIER"
          ? resolveConst(
              constInitializer(model.binding(reference)?.syntax()),
              model,
            )
          : undefined;
      if (!isString(key)) return;
      registerDiagnostic(shorthand ?? node, "error", message(member.text));
      return;
    }
    const value = resolveConst(unwrap(key), model);
    if (isString(value)) {
      registerDiagnostic(key, "error", message(member.text));
    }
  },
});

const message = (fn: string): string =>
  `Pass ${fn}() a crypto.SecretKey from crypto.createSecretKey(), not a string: a key in the source is no secret.`;
