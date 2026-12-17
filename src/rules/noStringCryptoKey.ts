import {
  type AnyJsAstNode,
  ast,
  defineRule,
  type JsBinaryExpression,
  registerDiagnostic,
  type SemanticModel,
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
// The same file's "Key Management" marks "BAD: Base64-encoded secrets (obscured, not
// secured)", `const SECRET = encode.convert({ string: 'bXlfc2VjcmV0X2tleQ==', ... })`:
// decoding a key does not make it secret, and `encode.convert` returns a string
// (N/encode.d.ts), which the verified results above show N/crypto refuses. A `+`
// with a string on either side is a string too, so both are reported with their own
// message, through a `const` as well; no new platform claim, only the verified one.
// Reported: a string or template literal, an `encode.convert()` call or a `+` with a
// string operand, directly or through a `const`.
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
      if (isString(key))
        registerDiagnostic(shorthand ?? node, "error", message(member.text));
      else if (isBuiltString(key, model))
        registerDiagnostic(shorthand ?? node, "error", built(member.text));
      return;
    }
    const value = resolveConst(unwrap(key), model);
    if (isString(value)) {
      registerDiagnostic(key, "error", message(member.text));
    } else if (isBuiltString(value, model)) {
      registerDiagnostic(key, "error", built(member.text));
    }
  },
});

/**
 * Whether an expression makes a string at run time: `encode.convert()` (typed to
 * return a string) or a `+` with a string or template literal on either side.
 */
function isBuiltString(
  node: AnyJsAstNode | undefined,
  model: SemanticModel,
  depth = 0,
): boolean {
  const value = resolveConst(unwrap(node), model);
  if (!value || depth > 5) return false;
  if (value.kind === "JS_CALL_EXPRESSION") {
    const callee = value.callee;
    if (callee?.kind !== "JS_STATIC_MEMBER_EXPRESSION") return false;
    const [receiver, member] = callee.children();
    return (
      member?.text === "convert" &&
      !!receiver &&
      moduleOfReceiver(receiver, model) === "N/encode"
    );
  }
  if (value.kind !== "JS_BINARY_EXPRESSION") return false;
  const binary = value as JsBinaryExpression;
  if (binary.operatorToken !== "+") return false;
  return [binary.left, binary.right].some((side) => {
    const operand = resolveConst(unwrap(side), model);
    return isString(operand) || isBuiltString(operand, model, depth + 1);
  });
}

const built = (fn: string): string =>
  `Pass ${fn}() a crypto.SecretKey from crypto.createSecretKey(), not a string built with encode.convert() or +: N/crypto refuses a string key, and a decoded or assembled key is no secret.`;

const message = (fn: string): string =>
  `Pass ${fn}() a crypto.SecretKey from crypto.createSecretKey(), not a string: a key in the source is no secret.`;
