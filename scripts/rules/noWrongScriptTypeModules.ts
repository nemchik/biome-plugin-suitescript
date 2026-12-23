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
    ["noWrongScriptTypeModules-import-type.ts", 0],
    ["noWrongScriptTypeModules-import-type-specifier.ts", 1],
  ],
  description:
    "No module the script type does not support, such as `N/currentRecord` in a server script or a server-only module in a client script",
  details:
    "`N/currentRecord` and `N/ui/dialog` are client-only. The declared `@NScriptType` decides the type.",
  example: "side-server.js",
  preset: "recommended",
  sources: [help("SuiteScript 2.1 modules", "chapter_4220488571")],
} satisfies RuleData;
