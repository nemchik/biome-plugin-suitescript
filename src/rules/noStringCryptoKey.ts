import {
  type AnyJsAstNode,
  ast,
  registerDiagnostic,
  type SemanticModel,
} from "@biomejs/runtime/plugin";
import { constInitializer, resolveConst, unwrap } from "../lib/bindings.ts";
import { defineRule } from "../lib/file.ts";
import { moduleOfReceiver } from "../lib/module-calls.ts";
import { objectMembers, optionsObject, propertyValue } from "../lib/options.ts";
import {
  isConstantString,
  isPlus,
  isStringLiteral,
  isUntaggedTemplate,
} from "../lib/strings.ts";

const KEYED = ["createCipher", "createDecipher", "createHmac"];
// String methods that return a string made from the one they are called on.
const STRING_METHODS = new Set([
  "concat",
  "normalize",
  "padEnd",
  "padStart",
  "repeat",
  "replace",
  "replaceAll",
  "slice",
  "substr",
  "substring",
  "toLocaleLowerCase",
  "toLocaleUpperCase",
  "toLowerCase",
  "toString",
  "toUpperCase",
  "trim",
  "trimEnd",
  "trimStart",
]);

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
// Reported: a string literal or a template whose `${}` hold only literals (a key in the
// source); a template with any other value, an `encode.convert()` call, a `+` with a
// string operand, or a string method called on one of those (`.toUpperCase()`) gets the
// "built" message; directly or through a `const`.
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

    const { at, value } = keyOption(options, node, model);
    if (isConstantString(value))
      registerDiagnostic(at, "error", literalKeyMessage(member.text));
    else if (isBuiltString(value, model))
      registerDiagnostic(at, "error", builtKeyMessage(member.text));
  },
});

/**
 * The `key` option's value (through a `const`) and the node to report it at: the
 * property's value, or a shorthand `{ key }` member (the call when neither is found).
 */
function keyOption(
  options: AnyJsAstNode,
  call: AnyJsAstNode,
  model: SemanticModel,
): { at: AnyJsAstNode; value: AnyJsAstNode | undefined } {
  const key = propertyValue(options, "key");
  if (key) return { at: key, value: resolveConst(unwrap(key), model) };
  const shorthand = objectMembers(options).find(
    (m) => m.kind === "JS_SHORTHAND_PROPERTY_OBJECT_MEMBER" && m.text === "key",
  );
  const reference = shorthand?.children()[0];
  const value =
    reference?.kind === "JS_REFERENCE_IDENTIFIER"
      ? resolveConst(
          constInitializer(model.binding(reference)?.syntax()),
          model,
        )
      : undefined;
  return { at: shorthand ?? call, value };
}

/**
 * Whether an expression makes a string at run time: a template with a value in it,
 * `encode.convert()` (typed to return a string), a `+` with a string or template
 * literal on either side, or a string method called on any of these.
 */
function isBuiltString(
  node: AnyJsAstNode | undefined,
  model: SemanticModel,
  depth = 0,
): boolean {
  const value = resolveConst(unwrap(node), model);
  if (!value || depth > 5) return false;
  if (isUntaggedTemplate(value)) return !isConstantString(value);
  if (value.kind === "JS_CALL_EXPRESSION") {
    const callee = value.callee;
    if (callee?.kind !== "JS_STATIC_MEMBER_EXPRESSION") return false;
    const [receiver, member] = callee.children();
    if (!receiver || !member) return false;
    if (STRING_METHODS.has(member.text)) {
      const on = resolveConst(unwrap(receiver), model);
      return isStringLiteral(on) || isBuiltString(on, model, depth + 1);
    }
    return (
      member.text === "convert" &&
      moduleOfReceiver(receiver, model) === "N/encode"
    );
  }
  if (!isPlus(value)) return false;
  return [value.left, value.right].some((side) => {
    const operand = resolveConst(unwrap(side), model);
    return isStringLiteral(operand) || isBuiltString(operand, model, depth + 1);
  });
}

const builtKeyMessage = (fn: string): string =>
  `Pass ${fn}() a crypto.SecretKey from crypto.createSecretKey(), not a string built with encode.convert(), + or a template: N/crypto refuses a string key, and a decoded or assembled key is no secret.`;

const literalKeyMessage = (fn: string): string =>
  `Pass ${fn}() a crypto.SecretKey from crypto.createSecretKey(), not a string: a key in the source is no secret.`;
