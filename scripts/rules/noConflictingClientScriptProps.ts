import { help, type RuleData } from "../sources.ts";

export default {
  cases: [
    ["r-server.js", 1],
    ["class-members-client-script.js", 1],
  ],
  description:
    "Do not set both `clientScriptFileId` and `clientScriptModulePath` on a form",
  details:
    "Oracle says setting the second one throws `PROPERTY_VALUE_CONFLICT`. That is unverified.",
  preset: "recommended",
  sources: [help("Form.clientScriptModulePath", "section_4625445350")],
} satisfies RuleData;
