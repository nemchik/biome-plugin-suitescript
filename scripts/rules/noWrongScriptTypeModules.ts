import { help, type RuleData } from "../sources.ts";

export default {
  cases: [
    ["tags-side.js", 1],
    ["tags-tool.js", 1],
    ["tags-ok.js", 0],
    ["declared-client.js", 1],
    ["declared-server.js", 1],
    ["declared-mismatch.js", 0],
    ["declared-invalid.js", 1],
  ],
  description:
    "No client-only module (`N/currentRecord`, `N/ui/dialog`) in a server script, a server-only one in a client script, or a module the script type does not support; the declared `@NScriptType` decides the type",
  example: "side-server.js",
  preset: "recommended",
  sources: [help("SuiteScript 2.1 modules", "chapter_4220488571")],
} satisfies RuleData;
