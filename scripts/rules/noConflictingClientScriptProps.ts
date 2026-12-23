import { help, type RuleData } from "../sources.ts";

export default {
  cases: [
    ["r-server.js", 1],
    ["messages-split-calls.js", 2],
  ],
  description:
    "Do not set both `clientScriptFileId` and `clientScriptModulePath` on a form",
  preset: "recommended",
  sources: [help("Form.clientScriptModulePath", "section_4625445350")],
} satisfies RuleData;
