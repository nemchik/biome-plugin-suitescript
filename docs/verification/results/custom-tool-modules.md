# Which of `N/http`, `N/https`, `N/llm` and `N/sftp` can a custom tool script load?

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-23
- **Method:** hand check by an agent with the maintainer's authorization ([ADR 0015](../../adr/0015-agents-run-hand-checks-only-when-the-maintainer-authorizes-them.md)), not a runner probe: `project:deploy` of a throwaway SDF project, one toolset per deploy, then each tool called once through the NetSuite AI connector
- **Script type:** CustomTool
- **Contradictions settled:** [C-053](../contradictions.md#c-053)
- **Issue:** [#323](https://github.com/nemchik/biome-plugin-suitescript/issues/323)

The SAFE guide says `N/http`, `N/https` and `N/sftp` are not supported in a custom tool script. Oracle's custom tool page says `N/llm` and `N/sftp` are not, and that `N/http` and `N/https` are.

## Test

Five toolsets, each with one custom tool that takes no input. Each script is version 2.1 and lists at most one module in `define`. The files are in `/SuiteScripts/bpshcft/`.

The control, `bpshcft_control`, with no module:

```js
/**
 * Hand check.
 *
 * @NApiVersion 2.1
 * @NScriptType CustomTool
 */
define([], () => ({
    bpshcft_control: async () => ({
        result: "no module",
    }),
}));
```

`bpshcft_http`:

```js
/**
 * Hand check.
 *
 * @NApiVersion 2.1
 * @NScriptType CustomTool
 */
define(["N/http"], (http) => ({
    bpshcft_http: async () => ({
        result: "N/http get is " + typeof http.get,
    }),
}));
```

`bpshcft_https`:

```js
/**
 * Hand check.
 *
 * @NApiVersion 2.1
 * @NScriptType CustomTool
 */
define(["N/https"], (https) => ({
    bpshcft_https: async () => ({
        result: "N/https get is " + typeof https.get,
    }),
}));
```

`bpshcft_llm`:

```js
/**
 * Hand check.
 *
 * @NApiVersion 2.1
 * @NScriptType CustomTool
 */
define(["N/llm"], (llm) => ({
    bpshcft_llm: async () => ({
        result: "N/llm generateText is " + typeof llm.generateText,
    }),
}));
```

`bpshcft_sftp`:

```js
/**
 * Hand check.
 *
 * @NApiVersion 2.1
 * @NScriptType CustomTool
 */
define(["N/sftp"], (sftp) => ({
    bpshcft_sftp: async () => ({
        result: "N/sftp createConnection is " + typeof sftp.createConnection,
    }),
}));
```

The toolset object of the control. The other four differ only in the names:

```xml
<toolset scriptid="custtoolset_bpshcft_control">
  <name>bpshcft control</name>
  <scriptfile>[/SuiteScripts/bpshcft/bpshcft_control.js]</scriptfile>
  <rpcschema>[/SuiteScripts/bpshcft/bpshcft_control_schema.json]</rpcschema>
  <exposetoaiconnector>T</exposetoaiconnector>
</toolset>
```

Its schema file, `bpshcft_control_schema.json`. The other four differ only in `name` and `title`:

```json
{
    "tools": [
        {
            "name": "bpshcft_control",
            "description": "Hand check. Returns a constant. Takes no input.",
            "inputSchema": {
                "type": "object",
                "properties": {},
                "required": []
            },
            "annotations": {
                "title": "bpshcft_control",
                "readOnlyHint": true,
                "idempotentHint": true,
                "openWorldHint": false
            }
        }
    ]
}
```

## Results

`project:validate` and the deploy succeeded for all five, with 0 errors and 0 warnings.

| Tool              | Module    | Call                                   |
| ----------------- | --------- | -------------------------------------- |
| `bpshcft_control` | none      | `{"result":"no module"}`               |
| `bpshcft_http`    | `N/http`  | `{"result":"N/http get is function"}`  |
| `bpshcft_https`   | `N/https` | `{"result":"N/https get is function"}` |
| `bpshcft_llm`     | `N/llm`   | error, below                           |
| `bpshcft_sftp`    | `N/sftp`  | error, below                           |

Both errors have the same text (the help link's address is replaced with `<help link>`):

```text
Couldn't load modules in the custom tool script because it uses unsupported modules. Remove the unsupported modules from the script. For more information, read the help topic SuiteScript 2.1 Custom Tool Script Type Reference: <help link>.
```

## Explanation

`N/http` and `N/https` load in a custom tool, and their `get` is a function. `N/llm` and `N/sftp` do not: the tool deploys, and calling it fails before its function returns anything. Neither `project:validate` nor the deploy caught either of the two, so the first sign was a failed call.

This matches Oracle's [custom tool page](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/article_1185045525.html) and its [error messages page](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/subsect_0804032431.html), which names `N/llm` and `N/sftp` as examples for this error. The [SAFE guide](../../../.agents/skills/netsuite-sdf-safe-guide/SKILL.md#L1772) is right about `N/sftp`, wrong about `N/http` and `N/https`, and does not name `N/llm`.

Not tested:

- Sending a request with `N/http` or `N/https`, to a permitted URL or any other. Oracle's custom tool page says "requests are limited to permitted URLs"; that is Oracle's claim, not a result of this check.
- Any other module.
- A module loaded with `require()` inside a tool instead of listed in `define`.

## Decision

- [C-053](../contradictions.md#c-053) is verified: Oracle's page is right about which of the four modules a custom tool can load.
- `noWrongScriptTypeModules` no longer reports `N/http` and `N/https` in a custom tool. It reported them on the SAFE guide's word, and a verified behavior overrides a source's claim about the platform ([Verified facts](../../rule-priority.md#verified-facts)). The guide's advice to call a Suitelet instead rests on the same claim, so no rule follows it.
- It keeps reporting `N/llm` and `N/sftp` as an `error`, and now cites this page.
- Updated in [#371](https://github.com/nemchik/biome-plugin-suitescript/issues/371): both failures are in loading the tool's modules, before its function runs, so a tool that lists either one is unrunnable ([ADR 0016](../../adr/0016-minimal-reports-only-verified-unrunnable-files.md)). `noUnsupportedModuleInCustomTool`, split from `noWrongScriptTypeModules`, reports them in `minimal`: in the array of a 2.1 file's first, top-level `define([...], callback)`, the shape tested here, and in an ES module's import that its build puts in that array (inferred, not deployed; [compiled-entry-point-shapes](compiled-entry-point-shapes.md) shows that NetSuite reads a compiled Suitelet as its `define`). Some shapes not tested here stay with `noWrongScriptTypeModules`, such as another `@NApiVersion`, a list held in a variable, a second `define()`, or a file with both a `define()` and an `import` or `export`.
- Updated in [#421](https://github.com/nemchik/biome-plugin-suitescript/issues/421): `noUnsupportedModuleInCustomTool` also reports a tool whose factory is not inline (given by name, built by a call, in parentheses, an object). That such a tool fails is inferred: [define-list-any-factory](define-list-any-factory.md) shows that NetSuite loads a Suitelet's list whatever the factory is, and the two were not tested together.

## Cleanup

Created in the sandbox: the toolsets `custtoolset_bpshcft_control`, `custtoolset_bpshcft_http`, `custtoolset_bpshcft_https`, `custtoolset_bpshcft_llm` and `custtoolset_bpshcft_sftp`, and ten files in `/SuiteScripts/bpshcft/` (a script and a schema for each).

On 2026-12-23 an agent, with the maintainer's approval, deleted everything through the NetSuite UI: the toolsets on Customization > Scripting > Custom Tools, which also removed each toolset's script record, deployment, script file and schema file, and then the `/SuiteScripts/bpshcft/` folder, once the files of [named-factory-entry-scripts](named-factory-entry-scripts.md) were gone too. A SuiteQL query afterwards on `script`, `scriptdeployment`, `file` and `mediaitemfolder` found nothing with `bpshcft` in its script id or name.
