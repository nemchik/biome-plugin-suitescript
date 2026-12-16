import { ast, defineRule, registerDiagnostic } from "@biomejs/runtime/plugin";
import { scriptSide } from "../lib/script-side.ts";

// Tier 1 (SAFE guide, quick-reference.md, pitfall 107): "Use `log.debug()` only for
// server-side scripts", with `console.log()` for client scripts.
// Verified (docs/verification/results/server-console.md): in a 2.1 RESTlet at 2026.2
// `console` is not defined, so every `console.*` call throws a ReferenceError and
// nothing reaches the execution log. ADR 0013: it breaks, so `error`, in `recommended`.
// Only a module positively inferred as a server script is checked: a library or a mixed
// module may be shared with client scripts, where `console` is correct.
const LOG_LEVEL: Record<string, string> = {
  error: "error",
  info: "audit",
  warn: "audit",
};

export const noServerConsole = defineRule({
  query: ast("JS_CALL_EXPRESSION"),
  run(node) {
    const callee = node.callee;
    if (callee?.kind !== "JS_STATIC_MEMBER_EXPRESSION") return;
    const [object, member] = callee.children();
    if (object?.text !== "console" || !member) return;
    if (scriptSide(node) !== "server") return;
    const level = LOG_LEVEL[member.text] ?? "debug";
    registerDiagnostic(
      node,
      "error",
      `console is not defined in server scripts, so console.${member.text}() throws; use log.${level}() instead.`,
    );
  },
});
