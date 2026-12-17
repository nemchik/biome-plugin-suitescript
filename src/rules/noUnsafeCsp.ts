import {
  type AnyJsAstNode,
  ast,
  defineRule,
  registerDiagnostic,
  type SemanticModel,
} from "@biomejs/runtime/plugin";
import { headerCall } from "../lib/headers.ts";
import { descendants } from "../lib/script-side.ts";

// A source that lets any script run: inline or eval'd code, any host (`*`) or any
// host over a scheme (`https:`).
const UNSAFE = /^('unsafe-inline'|'unsafe-eval'|\*|https?:)$/i;

/**
 * The text of every string literal and template literal in the value, in order,
 * joined with "; " (as `[...].join("; ")` would). A template keeps its own text, each
 * `${}` read as one placeholder word, so a nonce does not split its directive.
 */
function staticText(value: AnyJsAstNode, model: SemanticModel): string {
  let node = value;
  // `value: csp`, where `const csp = "..."` or `[...].join("; ")`.
  if (node.kind === "JS_IDENTIFIER_EXPRESSION") {
    const reference = node.children()[0];
    const binding =
      reference?.kind === "JS_REFERENCE_IDENTIFIER"
        ? model.binding(reference)?.syntax()
        : undefined;
    const initializer = binding?.parent
      ?.children()
      .find((c) => c.kind === "JS_INITIALIZER_CLAUSE")
      ?.children()[0];
    if (!initializer) return "";
    node = initializer;
  }
  const parts: string[] = [];
  for (const child of [node, ...descendants(node)]) {
    if (child.ancestors().some((a) => a.kind === "JS_TEMPLATE_EXPRESSION"))
      continue; // read with its template
    if (child.kind === "JS_STRING_LITERAL_EXPRESSION")
      parts.push(child.text.slice(1, -1));
    else if (child.kind === "JS_TEMPLATE_EXPRESSION")
      parts.push(templateText(child));
  }
  return parts.join("; ");
}

/** A template literal's text, with each `${}` (whatever braces it holds) as EXPRESSION. */
function templateText(template: AnyJsAstNode): string {
  const list = template
    .children()
    .find((c) => c.kind === "JS_TEMPLATE_ELEMENT_LIST");
  return (list?.children() ?? [])
    .map((element) =>
      element.kind === "JS_TEMPLATE_ELEMENT" ? "EXPRESSION" : element.text,
    )
    .join("");
}

/** The unsafe sources the policy allows for scripts, or none. */
function unsafeScriptSources(policy: string): string[] {
  const directives = new Map<string, string[]>();
  for (const directive of policy.split(";")) {
    const [name, ...sources] = directive.trim().split(/\s+/);
    if (name && !directives.has(name.toLowerCase()))
      directives.set(name.toLowerCase(), sources);
  }
  const sources =
    directives.get("script-src") ?? directives.get("default-src") ?? [];
  // CSP Level 3: with 'strict-dynamic' and a nonce or hash, a browser ignores host
  // and scheme sources and 'unsafe-inline'; 'unsafe-eval' still applies.
  const strictDynamic =
    sources.some((s) => s.toLowerCase() === "'strict-dynamic'") &&
    sources.some((s) => /^'(nonce|sha256|sha384|sha512)-/i.test(s));
  return sources.filter(
    (s) =>
      UNSAFE.test(s) && (!strictDynamic || s.toLowerCase() === "'unsafe-eval'"),
  );
}

// Tier 1: Oracle's OWASP skill, OSCP-037 (Medium, so `warn`: ADR 0013) and its CSP
// appendix (references/appendices/appendix-csp-header-templates.md, "Common CSP
// Mistakes"): "WRONG: script-src 'self' 'unsafe-inline'" ("completely defeats XSS
// protection"), "WRONG: script-src 'self' 'unsafe-eval'", and "WRONG: script-src *",
// "WRONG: script-src 'self' https:" ("Wildcards and overly broad schemes allow
// attackers to load scripts from any HTTPS domain"). Its directive table says
// `script-src` is "'self' with nonce or hash; never 'unsafe-inline'", while
// `style-src` allows "'unsafe-inline' only if strictly necessary", so only the
// script sources are checked (`script-src`, or `default-src` when there is none).
// Opt-in (no preset): the same appendix's SuiteCommerce Advanced template needs
// 'unsafe-eval' ("required for SuiteCommerce Advanced due to its template
// compilation engine"), and references/03 warns that "NetSuite's own UI relies on
// inline scripts" and suggests `Content-Security-Policy-Report-Only` first, which is
// not checked. References/09 marks BAD "script-src 'unsafe-inline' 'unsafe-eval'"
// ("defeats XSS protection entirely") and GOOD a policy with
// `script-src 'nonce-...' 'strict-dynamic' https:`, against the appendix's
// "WRONG: script-src 'self' https:" (C-046). CSP Level 3 settles it: with
// 'strict-dynamic' and a nonce or hash, a browser ignores host and scheme sources and
// 'unsafe-inline', so those are not reported there; 'unsafe-eval' still is.
// A browser rule, not a platform claim, so nothing to verify.
// Only static text is read; a policy built at runtime is not seen.
export const noUnsafeCsp = defineRule({
  query: ast("JS_CALL_EXPRESSION", { semantic: true }),
  run(node, { model }) {
    const header = headerCall(node);
    if (header?.name !== "content-security-policy" || !header.value) return;
    const unsafe = unsafeScriptSources(staticText(header.value, model));
    if (unsafe.length > 0) {
      registerDiagnostic(
        header.value,
        "warning",
        `This Content-Security-Policy lets any script run (${unsafe.join(", ")}); allow scripts by host, nonce or hash instead.`,
      );
    }
  },
});
