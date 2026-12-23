import { help, type RuleData, safe } from "../sources.ts";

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
    "Oracle's module table marks `N/currentRecord` and `N/ui/dialog` client-only. The declared `@NScriptType` decides the type.\n\nOracle says an unsupported module causes an execution error, but these two load with `require()` in a RESTlet, a Suitelet, a Scheduled and a Map/Reduce script (`getInputData`), and in a RESTlet their calls do the wrong thing without an error: `currentRecord.get()` returns `undefined`, and `N/ui/dialog` shows nothing and returns no Promise, with `dialog.confirm()` returning `true` ([C-055](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/contradictions.md#c-055)). Listing one in `define()` was not tested. `N/portlet`, also marked client-only, did not load in the account tested. What a server-only module does in a client script is unverified, and so are the modules reported in a custom tool or a bundle installation script. For `N/http` and `N/https` in a custom tool, Oracle's pages and its SAFE guide disagree ([C-053](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/contradictions.md#c-053)).",
  example: "side-server.js",
  preset: "recommended",
  sources: [
    help("SuiteScript 2.1 modules", "chapter_4220488571"),
    safe("SAFE guide, pitfall 83"),
  ],
  unconfirmed: [
    "server-promise-members",
    "server-promise-members-suitelet",
    "server-promise-members-scheduled",
    "server-promise-members-mapreduce",
    "server-promises-other-modules",
    "server-dialog-calls",
  ],
} satisfies RuleData;
