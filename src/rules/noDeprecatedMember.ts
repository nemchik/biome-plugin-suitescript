import { ast, registerDiagnostic } from "@biomejs/runtime/plugin";
import { calledFunction, oneLine } from "../lib/ast.ts";
import { defineRule } from "../lib/file.ts";
import {
  moduleCall,
  moduleOfReceiver,
  typingsOf,
} from "../lib/module-calls.ts";
import {
  objectMembers,
  optionsObject,
  propertyKeyName,
} from "../lib/options.ts";
import { TYPINGS } from "../lib/typings-data.ts";

/**
 * Deprecated options a verification shows NetSuite rejects, by module and function:
 * these are `error`, every other deprecation is `warn`.
 */
const FAILS: Record<string, Record<string, string[]>> = {
  "N/https": { requestSuitelet: ["external"] },
};

/** The name of every deprecated member in the data, of any module. */
const DEPRECATED = new Set(
  Object.values(TYPINGS).flatMap((t) => Object.keys(t.deprecated ?? {})),
);

/** The name of every function in the data that has a deprecated option. */
const WITH_DEPRECATED_OPTIONS = new Set(
  Object.values(TYPINGS).flatMap((t) => Object.keys(t.deprecatedOptions ?? {})),
);

const reason = (text: string): string => (text ? ` ${text}` : "");

// The type definitions (Tier 2) tag members and options `@deprecated`, and
// TypeScript users see a strikethrough for each. This rule gives JavaScript projects
// the same report from the generated data (scripts/sync-typings.ts reads the tags):
// a module export such as `llm.getRemainingFreeUsage` or `sso.generateSuiteSignOnToken`
// ("As of NetSuite 2025.1, the SuiteSignOn feature and the N/sso module are no longer
// supported"), and an option of a module function such as `ociConfig` ("As of 2026.2,
// the ociConfig object is no longer supported ... the values are ignored"). Members
// of returned objects (a `Column`, a `SecureString`) need types, so they are not
// checked.
//
// Severity (ADR 0013): a deprecated member still runs unless a verification shows
// otherwise, so the rule is `warn`, raised to `error` only for a verified failure.
// `https.requestSuitelet({ external })` is one: the https-request-suitelet
// verification (docs/verification/results/https-request-suitelet.md, C-016) shows
// it throws REQUEST_SUITELET_NO_LONGER_SUPPORTS_EXTERNAL_PARAMETER on 2026.2, and the
// typings say "The options.external parameter was removed in NetSuite 2024.1". Every
// other deprecation is unverified. The rule is in `recommended` because of its
// `error` part.
export const noDeprecatedMember = defineRule({
  query: ast("JS_STATIC_MEMBER_EXPRESSION", "JS_CALL_EXPRESSION", {
    semantic: true,
  }),
  run(node, { model }) {
    if (node.kind === "JS_STATIC_MEMBER_EXPRESSION") {
      const [object, member] = node.children();
      // The name first: it rules out most members, and which module an object is takes longer.
      if (!object || !member || !DEPRECATED.has(member.text)) return;
      const deprecated = typingsOf(moduleOfReceiver(object, model))?.deprecated;
      if (deprecated && Object.hasOwn(deprecated, member.text)) {
        registerDiagnostic(
          member,
          "warning",
          `${oneLine(node)} is deprecated in the type definitions.${reason(deprecated[member.text] ?? "")}`,
        );
      }
      return;
    }
    if (!WITH_DEPRECATED_OPTIONS.has(calledFunction(node) ?? "")) return;
    const call = moduleCall(node, model);
    const deprecated = call?.typings.deprecatedOptions?.[call.fn];
    const options = optionsObject(node);
    if (!call || !deprecated || !options) return;
    for (const member of objectMembers(options)) {
      if (member.kind !== "JS_PROPERTY_OBJECT_MEMBER") continue;
      const name = propertyKeyName(member);
      if (!name || !Object.hasOwn(deprecated, name)) continue;
      const text = reason(deprecated[name] ?? "");
      if (FAILS[call.module]?.[call.fn]?.includes(name)) {
        registerDiagnostic(
          member,
          "error",
          `${call.callee}() throws when given '${name}': the option is no longer supported.${text}`,
        );
      } else {
        registerDiagnostic(
          member,
          "warning",
          `The '${name}' option of ${call.callee}() is deprecated in the type definitions.${text}`,
        );
      }
    }
  },
});
