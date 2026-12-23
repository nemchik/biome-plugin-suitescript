import { help, type RuleData, safe } from "../sources.ts";

export default {
  cases: [
    ["tags-side.js", 1],
    ["tags-tool.js", 2],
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
    "Oracle's module table marks `N/currentRecord` and `N/ui/dialog` client-only. The declared `@NScriptType` decides the type.\n\nOracle says an unsupported module causes an execution error, but these two load with `require()` in a RESTlet, a Suitelet, a Scheduled and a Map/Reduce script (`getInputData`), and in a RESTlet their calls do the wrong thing without an error: `currentRecord.get()` returns `undefined`, and `N/ui/dialog` shows nothing and returns no Promise, with `dialog.confirm()` returning `true` ([C-055](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/contradictions.md#c-055)). Listing one in `define()` was not tested. `N/portlet`, also marked client-only, did not load in the account tested. What a server-only module does in a client script is unverified, and so is a custom module in a bundle installation script.\n\nA custom tool whose `define()` lists `N/llm` or `N/sftp` deploys, but calling it fails with \"Couldn't load modules in the custom tool script because it uses unsupported modules.\" ([custom-tool-modules](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/custom-tool-modules.md)). `N/http` and `N/https` load there and are not reported, although the SAFE guide says they are not supported ([C-053](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/contradictions.md#c-053)). Oracle says their requests are limited to permitted URLs; sending one was not tested. What `N/llm` or `N/sftp` does when a tool loads it with `require()`, and what a client-only module does in a tool, is unverified.",
  example: "side-server.js",
  preset: "recommended",
  sources: [
    help("SuiteScript 2.1 modules", "chapter_4220488571"),
    help("SuiteScript 2.1 custom tool script type", "article_1185045525"),
    {
      ...safe("SAFE guide, pitfall 83"),
      note: "it also lists `N/http` and `N/https`, which load in a custom tool",
    },
  ],
  unconfirmed: [
    "server-promise-members",
    "server-promise-members-suitelet",
    "server-promise-members-scheduled",
    "server-promise-members-mapreduce",
    "server-promises-other-modules",
    "server-dialog-calls",
  ],
  verifications: ["custom-tool-modules"],
} satisfies RuleData;
