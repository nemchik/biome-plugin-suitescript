import {
  type AnyJsAstNode,
  ast,
  registerDiagnostic,
} from "@biomejs/runtime/plugin";
import { calledMember, calleeText } from "../lib/ast.ts";
import { defineRule } from "../lib/file.ts";
import { callArguments } from "../lib/options.ts";

// Tier 3 (Oracle help, "Invalid JSON Parsing", subsect_158755281853, under "Differences
// Between SuiteScript 2.0 and SuiteScript 2.1"): "When invalid JSON is encountered, a
// syntax error is generated. [...] Also, including trailing commas in JSON strings is
// accepted in SuiteScript 2.0 but generates an error in SuiteScript 2.1." Its sample
// `JSON.parse('{"mykey" : 1, }')` "executes successfully" in 2.0 and throws "SyntaxError:
// Invalid JSON" in 2.1. The page's advice: "make sure you use the JSON format that is
// compatible with the ECMAScript specification."
// The code throws, so the rule is `error` (ADR 0013). Only a string or template literal
// with no substitutions is checked: a computed argument cannot be judged without guessing.
// Client scripts are checked too: a browser's JSON.parse follows the same specification.
// Verified for 2.1 (docs/verification/results/json-parse-invalid.md): a trailing comma,
// quoted or unquoted non-JSON keys, a bare word, "" and "01" all throw SyntaxError.
const SIMPLE_ESCAPES: Record<string, string> = {
  "0": "\0",
  b: "\b",
  f: "\f",
  n: "\n",
  r: "\r",
  t: "\t",
  v: "\v",
};

// An escaped line terminator is a line continuation: it adds nothing to the value.
const LINE_CONTINUATIONS = [
  "\r\n",
  "\n",
  "\r",
  String.fromCharCode(0x2028),
  String.fromCharCode(0x2029),
];

/** The value of a JavaScript string or template literal body, escapes resolved. */
function decode(body: string): string {
  return body.replace(
    /\\(u\{([0-9a-fA-F]+)\}|u([0-9a-fA-F]{4})|x([0-9a-fA-F]{2})|\r\n|[\s\S])/g,
    (_, sequence: string, codePoint?: string, unit?: string, byte?: string) => {
      const hex = codePoint ?? unit ?? byte;
      if (hex) return String.fromCodePoint(Number.parseInt(hex, 16));
      if (LINE_CONTINUATIONS.includes(sequence)) return "";
      return SIMPLE_ESCAPES[sequence] ?? sequence;
    },
  );
}

/** The text a literal argument holds, or undefined when it is not a plain literal. */
function literalValue(node: AnyJsAstNode): string | undefined {
  if (node.kind === "JS_STRING_LITERAL_EXPRESSION")
    return decode(node.text.slice(1, -1));
  if (node.kind === "JS_TEMPLATE_EXPRESSION" && node.text.startsWith("`")) {
    if (node.text.includes("${")) return undefined;
    return decode(node.text.slice(1, -1));
  }
  return undefined;
}

export const noInvalidJsonLiteral = defineRule({
  query: ast("JS_CALL_EXPRESSION"),
  run(node) {
    if (calledMember(node) !== "parse") return;
    if (calleeText(node) !== "JSON.parse") return;
    const first = callArguments(node)[0];
    if (!first) return;
    const value = literalValue(first);
    if (value === undefined) return;
    try {
      JSON.parse(value);
    } catch {
      registerDiagnostic(
        first,
        "error",
        "This string is not valid JSON, so JSON.parse() throws in SuiteScript 2.1 (2.0 accepted trailing commas); fix the JSON.",
      );
    }
  },
});
