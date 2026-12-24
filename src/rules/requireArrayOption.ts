import { ast, registerDiagnostic } from "@biomejs/runtime/plugin";
import { defineRule } from "../lib/file.ts";
import { moduleCall } from "../lib/module-calls.ts";
import {
  objectMembers,
  optionsObject,
  propertyKeyName,
} from "../lib/options.ts";

/** Options that NetSuite throws on unless they are arrays, by module and function. */
const ARRAY_OPTIONS: Record<string, Record<string, string[]>> = {
  "N/commerce/recordView": { viewItems: ["fields"] },
  "N/email": { send: ["bcc", "cc"] },
};

/** Literals that are certainly not arrays; anything else may hold one. */
const SCALARS = [
  "JS_BOOLEAN_LITERAL_EXPRESSION",
  "JS_NUMBER_LITERAL_EXPRESSION",
  "JS_STRING_LITERAL_EXPRESSION",
  "JS_TEMPLATE_EXPRESSION",
];

// The type definitions (Tier 2) type these options as arrays only, and their
// repository's verifications (NetSuite 2026.2) show a single value throws:
// - email-send-recipients: "`cc` and `bcc` must be arrays: a single id or address
//   throws `WRONG_PARAMETER_TYPE`, although `recipients` accepts a single value"
//   (https://github.com/headintheclouddev/typings-suitescript-2.1/blob/47f906986ddf44e251ca91c10fdddeb88bb54a57/verification/results/email-send-recipients.md);
// - commerce-recordview: "`viewItems` with `fields` as a single string throws
//   `SSS_INVALID_TYPE_ARG`, so it needs an array"
//   (https://github.com/headintheclouddev/typings-suitescript-2.1/blob/47f906986ddf44e251ca91c10fdddeb88bb54a57/verification/results/commerce-recordview.md).
// The call throws, so this is `error` in `recommended` (ADR 0013). Only the
// verified options are checked: `viewWebsite`'s `fields` is typed `string |
// string[]` and its string form is untested. Only literals are reported, since a
// variable may hold an array. Our own runs (NetSuite 2026.2) confirm both:
// docs/verification/results/email-send-scalar-cc.md (`cc` and `bcc` throw
// `WRONG_PARAMETER_TYPE`, so no mail is sent) and
// docs/verification/results/recordview-scalar-fields.md (`fields` throws
// `SSS_INVALID_TYPE_ARG` before any lookup).
export const requireArrayOption = defineRule({
  query: ast("JS_CALL_EXPRESSION", { semantic: true }),
  run(node, { model }) {
    const call = moduleCall(node, model);
    if (!call) return;
    const names = ARRAY_OPTIONS[call.module]?.[call.fn];
    const options = optionsObject(node);
    if (!names || !options) return;
    for (const member of objectMembers(options)) {
      if (member.kind !== "JS_PROPERTY_OBJECT_MEMBER") continue;
      const name = propertyKeyName(member);
      const value = member.children()[1];
      if (name && names.includes(name) && SCALARS.includes(value?.kind ?? "")) {
        registerDiagnostic(
          value ?? member,
          "error",
          `${call.callee}() throws unless '${name}' is an array: wrap the value in [ ].`,
        );
      }
    }
  },
});
