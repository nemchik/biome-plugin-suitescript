import { ast, defineRule, registerDiagnostic } from "@biomejs/runtime/plugin";
import { moduleCall } from "../lib/module-calls.ts";
import { optionsObject, propertyValue } from "../lib/options.ts";

const MESSAGE =
  "Do not make a saved search public from a script; set its audience through review once the business approves it.";

// Tier 1: Oracle's SAFE guide, pitfall 134 (SKILL.md): "Do not set `isPublic = true`
// by default; public saved searches require explicit business approval." Its Saved
// Search Creator sample says "SECURITY: Do not make generated searches public by
// default. If broader visibility is required, import the search into SDF first,
// then set the approved audience/public flag through the normal review process."
// `isPublic` is an option of `search.create` and a property of `search.Search`
// (type definitions, N/search.d.ts). Not a security pitfall the OWASP skill rates,
// so `warn` as a convention (ADR 0013). Opt-in (no preset): the guide allows a
// public search once the business approves it, which the code can't show. A
// recommendation, not a platform claim, so nothing to verify. `x.isPublic = true`
// is reported on any receiver; only `search` declares the property.
export const noPublicSavedSearch = defineRule({
  query: ast("JS_CALL_EXPRESSION", "JS_ASSIGNMENT_EXPRESSION", {
    semantic: true,
  }),
  run(node, { model }) {
    if (node.kind === "JS_ASSIGNMENT_EXPRESSION") {
      const [target, value] = node.children();
      if (
        target?.kind === "JS_STATIC_MEMBER_ASSIGNMENT" &&
        target.children()[1]?.text === "isPublic" &&
        value?.text === "true"
      ) {
        registerDiagnostic(value, "warning", MESSAGE);
      }
      return;
    }
    const call = moduleCall(node, model);
    if (call?.module !== "N/search" || call.fn !== "create") return;
    const options = optionsObject(node);
    const isPublic = options && propertyValue(options, "isPublic");
    if (isPublic?.text === "true") {
      registerDiagnostic(isPublic, "warning", MESSAGE);
    }
  },
});
