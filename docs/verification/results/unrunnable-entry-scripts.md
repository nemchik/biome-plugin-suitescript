# Which entry-script mistakes NetSuite refuses: upload, script record and run

- **NetSuite version:** 2026.2
- **Account type:** sandbox (account preferences: "Execute SuiteScript 2.x Server Scripts as" 2.0, "Execute SuiteScript 2.0 Server Scripts as 2.1" unchecked except where a case or round says otherwise, so 2.0 and 2.x run on Rhino and 2.1 on Graal)
- **Date:** 2026-12-18 (seventh and eighth rounds 2026-12-19)
- **Method:** hand check by an agent with the maintainer's authorization, not a runner probe: SuiteCloud `project:deploy` of a throwaway SDF project, one Suitelet or RESTlet object at a time (status Testing), each deployed Suitelet opened with a same-origin `fetch` in the logged-in browser session; three files also uploaded through the File Cabinet's New File page; one account preference checked for one case and restored, and the other set to 2.1 for the eighth round and set back to 2.0; everything deleted afterwards (see Cleanup)
- **Script type:** Suitelet, RESTlet, scheduled script, client script, libraries
- **Contradictions settled:** C-011 (extended to Suitelets and to script record creation)
- **Issue:** [#257](https://github.com/nemchik/biome-plugin-suitescript/issues/257)

`minimal` reports only code that is unrunnable: NetSuite rejects the file on upload or SDF deploy, refuses to create a script record from it, or the file throws while it loads, before any entry point runs. The question for each candidate rule: does a file that declares `@NScriptType` and has the mistake fail at one of those steps, every time? [es2015-syntax-in-2-0-entry](es2015-syntax-in-2-0-entry.md) settled arrow functions, `let`, template literals, classes and object destructuring in a 2.0 entry script; this page covers the rest of `noModernSyntaxInSuiteScript20`'s syntax kinds and the other candidates. What happens in a library is in [library-load-tags-and-modules](library-load-tags-and-modules.md), [library-load-define-shapes](library-load-define-shapes.md) and [module-scope-calls-lazy-library](module-scope-calls-lazy-library.md).

## Test

Every case is its own file in `/SuiteScripts/probe257/` with its own script object, deployed alone, since a combined deploy stops at the first failing object. Most files are an ES5 Suitelet whose `onRequest` runs one line (which sets `r`) inside a `try/catch` and writes the result:

```js
/**
 * Hand check 257.
 * @NApiVersion 2.0
 * @NScriptType Suitelet
 */
define([], function () {
    function onRequest(context) {
        var out = {
            file: "s_array_destr",
            tag: "2.0",
            promise: typeof Promise,
            toSource: typeof Object.prototype.toSource,
        };
        try {
            var [a] = [1];
            var r = a;
            out.result = String(r);
        } catch (e) {
            out.result = "THROWS: " + e.name + ": " + e.message;
        }
        context.response.write(JSON.stringify(out));
    }
    return { onRequest: onRequest };
});
```

The cases, by group:

- **Syntax in a 2.0 Suitelet** (`noModernSyntaxInSuiteScript20`), one line each:
    - control: `var r = 7;`
    - `&&=`: `var r = 1; r &&= 2;`
    - array destructuring: `var [a] = [1]; var r = a;`
    - async function: `async function f() { return 1; } var r = typeof f;`
    - BigInt: `var r = String(1n);`
    - computed property: `var k = "a"; var o = { [k]: 1 }; var r = o.a;`
    - default parameter: `function f(a = 1) { return a; } var r = f();`
    - destructuring assignment: `var a; [a] = [1]; var r = a;`
    - `**`: `var r = 2 ** 3;`
    - `**=`: `var r = 2; r **= 3;`
    - for...of: `var r = 0; for (var v of [1, 2]) { r += v; }`
    - generator: `function* g() { yield 1; } var r = g().next().value;`
    - `import()`: `var r = typeof import("N/runtime");`
    - `import.meta`: `var r = typeof import.meta;`
    - shorthand method: `var o = { m() { return 1; } }; var r = o.m();`
    - `new.target`: `function F() { this.t = typeof new.target; } var r = new F().t;`
    - `??`: `var x = null; var r = x ?? 1;`
    - `??=`: `var r = null; r ??= 1;`
    - `?.`: `var o = {}; var r = String(o?.a);`
    - `||=`: `var r = 0; r ||= 2;`
    - rest parameter: `function f(...a) { return a.length; } var r = f(1, 2);`
    - shorthand property: `var a = 1; var o = { a }; var r = o.a;`
    - array spread: `var r = [0].concat([...[1, 2]]).join(",");`
    - call spread: `function f(a, b) { return a + b; } var r = f(...[1, 2]);`
    - object spread: `var o = { a: 1 }; var r = JSON.stringify({ ...o, b: 2 });`
    - object destructuring with `var`: `var { a } = { a: 6 }; var r = a;`
    - an ES module: `import runtime from "N/runtime";` and `export function onRequest(context) { ... }` in place of `define`
- **The 2.0 preference:** a 2.0 Suitelet with `var f = (x) => x + 1; var r = f(1);`, deployed with "Execute SuiteScript 2.0 Server Scripts as 2.1" checked.
- **Dependencies** (`noSuiteScript21OnlyModule`, `noInvalidModules`): `N/llm` as a dependency of a 2.x Suitelet and of a 2.x RESTlet (`define(["N/llm"], function (llm) { ... return { get: get }; })`); `N/types` and `N/doesnotexist` as dependencies of a 2.1 Suitelet.
- **`define` shapes** (`noMultipleDefine`, `noRequireInsteadOfDefine`): a 2.1 Suitelet followed by a second `define([], function () { return { other: 1 }; });`; a 2.1 Suitelet whose only top-level call is `require(["N/runtime"], function (runtime) { ... return { onRequest: onRequest }; });`.
- **Tags with no value** (`requireApiVersion`, `requireScriptType`): a Suitelet with `@NApiVersion` and no value (also with a `<defaultfunction>` in its object, as SDF asked); a 2.1 Suitelet with `@NScriptType` and no value.
- **Module scope** (`noModuleScopeApiCalls`): a 2.1 Suitelet with one uncaught line in its `define` callback, before `onRequest`:
    - control: `var early = typeof record.create;`
    - `var early = runtime.getCurrentUser().id;`
    - `var early = record.create({ type: "customer" });`
    - `var early = record.load({ type: "employee", id: runtime.getCurrentUser().id });`
    - `var early = search.create({ type: "customer", columns: ["entityid"] }).run().getRange({ start: 0, end: 1 });`
- **Module scope, second round** (deployed the same day, after the results above, to settle what a minimal rule may report): the same shape, with:
    - `var early = runtime.getCurrentScript().id;`
    - `var early = runtime.envType;` (a property, not a call)
    - `var early = search.createColumn({ name: "entityid" });`
    - `var early = format.format({ value: new Date(2026, 0, 2), type: format.Type.DATE });`
    - `log.debug("hand check 257", "module scope");` with `N/log` as a dependency, and the same line with no dependency (the global `log`)
    - `var early; try { early = record.create({ type: "customer" }); } catch (e) { early = "CAUGHT: " + e.name; }`
- **Libraries as dependencies:** a 2.1 Suitelet with `define(["./bps12_lib_bogus"], ...)`, where the library is tagged `@NApiVersion 2.1` and `@NScriptType Bogus`; and one with `define(["./bps12_lib_scope"], ...)`, where the library is `define(["N/record"], function (record) { var early = record.create({ type: "customer" }); return { name: "lib_scope", early: typeof early }; });`. Each deploy listed the library file and the Suitelet.
- **File Cabinet uploads:** the two-`define` Suitelet and the two tags-with-no-value Suitelets uploaded through the New File page.
- **Third round** (deployed the same day, after the code review, to test what the first two left untested; same method, one object at a time):
    - 2.0 Suitelets, one line each in `onRequest`: class expression `var K = class {}; var r = typeof K;`; `let` in a `for` head `var r = 0; for (let i = 0; i < 2; i++) { r += i; }`; async function expression `var f = async function () { return 1; }; var r = typeof f;`; generator function expression `var g = function* () { yield 1; }; var r = g().next().value;`; optional call `var o = {}; var r = String(o.f?.());`; optional computed member `var o = {}; var k = "a"; var r = String(o?.[k]);`; array rest `var [a, ...b] = [1, 2, 3]; var r = b.length;`; array default `var [a = 1] = []; var r = a;`; object destructuring assignment written in full `var a; ({ a: a } = { a: 1 }); var r = a;`; object destructuring declaration written in full `var { a: a } = { a: 1 }; var r = a;`; shorthand object destructuring assignment `var a; ({ a } = { a: 1 }); var r = a;`.
    - 2.0 Suitelets with an ES module statement alone: `import runtime from "N/runtime";` above a normal `define`; and a normal `define` followed by `export var marker = 1;`.
    - 2.0 client scripts (`clientscript` objects with no deployment): an ES5 control (`pageInit` holding `var r = 7;`) and `var f = (x) => x + 1; var r = f(1);`.
    - 2.1 client scripts: an ES5 control, and `define(["N/bogus"], function (bogus) { ... return { pageInit: pageInit }; })`.
    - 2.1 Suitelets with one uncaught line in the `define` callback: `var early = query.runSuiteQL({ query: "SELECT 1 AS one FROM dual" }).results.length;`, `var early = https.get({ url: "https://example.com" }).code;`, `var early = JSON.stringify(search.lookupFields({ type: "currency", id: 1, columns: ["name"] }));`, `var early = file.load({ id: "SuiteScripts/probe257/bps12_n_file.js" }).name;` (the file itself), `var early = config.load({ type: config.Type.COMPANY_INFORMATION }).type;`, `var early = currency.exchangeRate({ source: "USD", target: "USD" });`, and `log.audit(...)`, `log.error(...)` and `log.emergency(...)` with `N/log` as a dependency, one file each.
- **Fourth round** (deployed the same day, to settle which libraries make a dependent script unrunnable; same method; every file 2.1; the libraries have no `@NScriptType`):
    - Libraries: `z_lib_fn_swc`, in the shape swc compiles an ES module to (`define(["require", "exports", "N/record", "N/log"], function (require, exports, _record, _log) { ... })`, the exports set with getters through `Object.defineProperty`), whose only governed calls (`_record.create`, `_log.audit`) are inside an exported arrow function; `z_lib_scope_swc`, the same shape with `const draft = _record.create({ type: "customer" });` at module scope; `z_lib_scope_plain`, `define(["N/record"], function (record) { var early = record.create({ type: "customer" }); return { early: early }; })`; and `z_lib_mid`, a library with no API call that lists `z_lib_scope_plain` as its dependency. No library uses `typeof`.
    - Scheduled scripts (`scheduledscript` objects with no deployment): `z_ss_fn` (swc shape, entry point set on `exports`, depends on `z_lib_fn_swc` and calls its function in `execute`), `z_ss_scope_swc` (depends on `z_lib_scope_swc`), `z_ss_scope_plain` (depends on `z_lib_scope_plain`) and `z_ss_transitive` (depends on `z_lib_mid`).
    - A Suitelet, `z_sl_fn` (swc shape), that depends on `z_lib_fn_swc` and writes the result of its function, opened with a same-origin `fetch`.
- **Fifth round** (the same day, patterns found at module scope in a working SDF project; Suitelets, each opened with a same-origin `fetch` if deployed; every file 2.1 unless noted):
    - Suitelets that depend on one library each: `w_lib_enum`, `var MAP = { so: record.Type.SALES_ORDER, group: search.Summary.GROUP, asc: search.Sort.ASC, tz: format.Timezone.AMERICA_CHICAGO, post: https.Method.POST };`; `w_lib_error`, `var ERRS = { custom: error.create({ name: "HC257_ERR", message: "made at module scope", notifyOff: true }) };`; `w_lib_init`, `var C = cons.INITIALIZE();` where `w_lib_cons`'s `INITIALIZE` only builds an object whose helper function calls `format.format`; `w_lib_utils_defs`, swc shape, `const remainingUsage = () => _runtime.getCurrentScript().getRemainingUsage();` and `const logProps = ({ timestampStart }) => ({ ..., remainingUsage: remainingUsage() });`, with the entry point calling `logProps`; and `w_lib_utils_call`, the same plus `const startup = logProps({ timestampStart: new Date() });` at module scope.
    - Suitelets with one enum read at module scope, `var AT = <read>;`, no library: `record.Type.SALES_ORDER`, `search.Summary.GROUP`, `search.Sort.ASC`, `format.Timezone.AMERICA_CHICAGO`, `https.Method.POST`, `serverWidget.FieldType.TEXT`, and `record.Type.SALES_ORDER` in a Suitelet tagged `@NApiVersion 2.x`.
- **Sixth round** (the same day, after a second code review: other engines, client scripts and `module.exports`; Suitelets opened with a same-origin `fetch` if deployed; the libraries are tagged 2.1 and write `typeof Promise`):
    - 2.0 Suitelets with `var early = record.create({ type: "customer" });` in the `define` callback, and with `log.debug("hand check 257", "module scope");` (`N/log` as a dependency).
    - 2.x Suitelets that depend on `v_lib21_create` (`var early = record.create({ type: "customer" });` at module scope) and on `v_lib21_type` (`var TYPES = { so: record.Type.SALES_ORDER };`).
    - 2.1 client scripts (`clientscript` objects, no deployment): `record.create` in the `define` callback, and a dependency on `v_lib21_create`.
    - A 2.1 Suitelet that sets its entry point with `module.exports = { onRequest: onRequest };` (`define(["module"], function (module) { ... })`) and returns nothing.
- **Seventh round** (2026-12-19, after a third code review: whether the entry-script results above hold under 2.x, and a module id equal to the file's own path; Suitelets, ECMAScript 5, `N/log` as the only dependency, each returning `{ onRequest: onRequest }` unless stated):
    - 2.x: a control with a plain `define`; `define("probe_u_2x_named", [...], ...)`; a top-level `require([...], ...)` and no `define`; a `define` that returns `{ handleRequest: onRequest }`.
    - 2.1: `define("/SuiteScripts/probe257/bps12_u_21_own_abs", ...)` and `define("SuiteScripts/probe257/bps12_u_21_own_rel", ...)`, each the file's own path without `.js`.
- **Eighth round** (2026-12-19, after a fourth code review: whether the 2.0 results hold for 2.x files when "Execute SuiteScript 2.x Server Scripts as" is 2.1; that preference set to 2.1 and saved, "Execute SuiteScript 2.0 Server Scripts as 2.1" unchecked, then the preference set back to 2.0; Suitelets opened with a same-origin `fetch` if deployed, each writing `typeof Promise`):
    - 2.x Suitelets: an ECMAScript 5 control; `var f = (x) => x + 1;` in the `define` callback; `let n = 1;` in the `define` callback; `N/llm` as the only dependency; `var TYPES = { so: record.Type.SALES_ORDER };` in the `define` callback.
    - A 2.0 Suitelet with `var f = (x) => x + 1;` in the `define` callback (control: the 2.0 preference was unchanged).
    - A 2.x client script (`clientscript` object, no deployment) with `var f = (x) => x + 1;` in the `define` callback.

## Results

SDF deploys (`project:deploy`, one object each). "Refused" means FILE_UPLOAD succeeded and CUSTOM_OBJECT_CREATION failed, with these details:

- **Refused, "SuiteScript 2.0 entry point scripts must implement one script type function."** (NetSuite could not read the file under 2.0): `&&=`, async function, BigInt, computed property, default parameter, `**`, `**=`, for...of, generator, shorthand method, `new.target`, `??`, `??=`, `?.`, `||=`, rest parameter, shorthand property, array spread, call spread, object spread, object destructuring with `var`, the ES module, and the arrow function with the preference checked.
- **Deployed and ran** (2.0 on Rhino: `promise undefined`, `toSource function`): the control (`7`), array destructuring (`1`), destructuring assignment (`1`). `import()` and `import.meta` deployed too, and their line threw when it ran: `THROWS: ReferenceError: "import" is not defined.` (status 200, the rest of `onRequest` ran).
- **Refused, `MODULE_DOES_NOT_EXIST`:** `N/llm` in the 2.x Suitelet and in the 2.x RESTlet (`Module does not exist: /SS_SCRIPT_FOR_METADATA.js`, from Rhino); `N/types` (`Module does not exist: N/types.js`) and `N/doesnotexist` (`Module does not exist: N/doesnotexist.js`) in the 2.1 Suitelet. Each detail starts `Fail to evaluate script:`.
- **Two `define` calls:** deployed, and the Suitelet ran the first one: `{"file":"d_two_defines","which":"first"}`.
- **Top-level `require` and no `define`:** refused, "SuiteScript 2.1 entry point scripts must implement one script type function."
- **`@NApiVersion` with no value:** SDF read the file as 1.0 ("The object field defaultfunction is missing.", with a warning that "The project contains SuiteScript 1.0 script files"). With a `<defaultfunction>`, refused: `Failed to validate script file: Invalid JSDoc tag value; valid values are: @NApiVersion [2.X, 2.x, 2.0, 2.1]%n%n@NApiVersion value is invalid: <empty>;  valid values are [2.X, 2.x, 2.0, 2.1].`
- **`@NScriptType` with no value:** refused, `Failed to validate script file: Unsupported script type "" provided for @NScriptType.` followed by the same list of supported types as in [library-load-tags-and-modules](library-load-tags-and-modules.md).
- **Module scope:** the control deployed and ran (`{"file":"g_control","at":"string"}`). The four others were each refused: `Fail to evaluate script: {"type":"error.SuiteScriptError","name":"SUITESCRIPT_API_UNAVAILABLE_IN_DEFINE","message":"All SuiteScript API Modules are unavailable while executing your define callback.", ...}`. The stack names the first call that failed, which is not always the one under test: `runtime.getCurrentUser()` (column 17, the `getCurrentUser` case); `record.create` (inside `recordImpl.js`, the `create` case); `runtime.getCurrentUser()` inside the `record.load` options (column 53), so `record.load` itself was never reached; and `search.create` (column 24), so `getRange` was never reached.
- **Module scope, second round:** refused with the same `SUITESCRIPT_API_UNAVAILABLE_IN_DEFINE`: `runtime.envType` (the stack names the property access), `format.format`, and `log.debug` both through `N/log` and as the global (their detail is only `Fail to evaluate script: All SuiteScript API Modules are unavailable while executing your define callback.`). Deployed and ran: `getCurrentScript()` (`{"file":"h_script","at":"string","value":"customscript_bps12_h_script"}`), `createColumn()` (`{"file":"h_column","at":"object","value":"search.Column"}`), and `record.create` inside `try` (`{"file":"h_try","at":"string","value":"CAUGHT: SSS_USAGE_LIMIT_EXCEEDED"}`: the record was created, and when the Suitelet ran, the call threw a usage-limit error that the `catch` caught).
- **Libraries as dependencies:** the Suitelet depending on the library with a bogus script type was refused with `FAILED_TO_VALIDATE_SCRIPT_FILE` (`Unsupported script type "Bogus"`), after FILE_UPLOAD had uploaded the library itself without complaint. The Suitelet depending on the library with `record.create` at its module scope was refused with `SUITESCRIPT_API_UNAVAILABLE_IN_DEFINE`.
- **Fourth round:** `z_ss_fn` and `z_sl_fn` deployed; `z_sl_fn` returned `{"file":"z_sl_fn","make":"object"}` (status 200: the library's function created the record object). `z_ss_scope_swc`, `z_ss_scope_plain` and `z_ss_transitive` were each refused with `SUITESCRIPT_API_UNAVAILABLE_IN_DEFINE`; the stack ends in the library with the call: `at Object.<anonymous> (/SuiteScripts/probe257/bps12_z_lib_scope_swc.js:16:27)` for the first, `at /SuiteScripts/probe257/bps12_z_lib_scope_plain.js:6:24` for the other two, so for `z_ss_transitive` the failure came from the dependency of its dependency.
- **Fifth round:** refused with `SUITESCRIPT_API_UNAVAILABLE_IN_DEFINE`: the Suitelet on `w_lib_enum` (stack `at /SuiteScripts/probe257/bps12_w_lib_enum.js:6:21`, the `record.Type` read), the 2.1 Suitelet reading `record.Type.SALES_ORDER` (`bps12_e_record_type.js:7:14`), and the Suitelet on `w_lib_utils_call` (stack `at remainingUsage (...bps12_w_lib_utils_call.js:8:62)`, `at logProps (...:9:102)`, `at Object.<anonymous> (...:10:21)`). Deployed and ran: `w_lib_error` (`"HC257_ERR: made at module scope"`), `w_lib_init` (`"customrecord_x string"`), `w_lib_utils_defs` (`{"start":"...","remainingUsage":1000}`), and the reads `search.Summary.GROUP` (`"GROUP"`), `search.Sort.ASC` (`"ASC"`), `format.Timezone.AMERICA_CHICAGO` (`"America/Chicago"`), `https.Method.POST` (`"POST"`), `serverWidget.FieldType.TEXT` (`"TEXT"`), and `record.Type.SALES_ORDER` in the 2.x Suitelet (`"salesorder"`, on Rhino: `promise undefined`).
- **Sixth round:** refused: both 2.0 Suitelets (`Fail to evaluate script: All SuiteScript API Modules are unavailable while executing your define callback.`, the 2.0 form of the message), and both client scripts (`SUITESCRIPT_API_UNAVAILABLE_IN_DEFINE`, the stack ending in `bps12_v_cs_create.js` and in `bps12_v_lib21_create.js`). Deployed and ran: the 2.x Suitelet on `v_lib21_create` (`{"engine":"undefined","value":"undefined object"}`: the 2.1 library ran on SuiteScript 2.0 and its `record.create` returned a record), the 2.x Suitelet on `v_lib21_type` (`"undefined salesorder"`), and the `module.exports` Suitelet (`{"file":"v_module_exports","engine":"function"}`).

- **Seventh round:** the 2.x control deployed and ran (`{"file":"u_2x_control","engine":"undefined"}`, Rhino). The other five uploaded and were refused at custom object creation: the three 2.x Suitelets with "SuiteScript 2.x entry point scripts must implement one script type function.", the two 2.1 Suitelets named after their own path with "SuiteScript 2.1 entry point scripts must implement one script type function."

- **Eighth round:** the 2.x control and the 2.x `record.Type` Suitelet deployed and ran on Graal (`{"file":"k_2x_engine","engine":"function","value":"es5"}`, `{"file":"k_2x_type","engine":"function","value":"salesorder"}`). Refused at custom object creation: the 2.x arrow-function and `let` Suitelets and the 2.x client script ("SuiteScript 2.x entry point scripts must implement one script type function."), the 2.x `N/llm` Suitelet (`Fail to evaluate script`, `MODULE_DOES_NOT_EXIST`, "Module does not exist: /SS_SCRIPT_FOR_METADATA.js", in an error object whose members are Rhino `org.mozilla.javascript` functions), and the 2.0 Suitelet ("SuiteScript 2.0 entry point scripts must implement one script type function."). With the preference set back to 2.0, and the General Preferences page showing 2.0 after a reload, the 2.x control ran on Rhino (`"engine":"undefined"`).

File Cabinet uploads (recorded by hand from the page):

- Two `define` calls: saved, no notice.
- `@NScriptType` with no value: refused, a page titled "Notice" reading `Failed to validate script file: Unsupported script type "" provided for @NScriptType.` and the list of supported types.
- `@NApiVersion` with no value: refused, a page titled "Notice" reading `Failed to validate script file: Invalid JSDoc tag value; valid values are: @NApiVersion [2.X, 2.x, 2.0, 2.1]%n%n@NApiVersion value is invalid: <empty>; valid values are [2.X, 2.x, 2.0, 2.1].`

Raw output of the deploy of the `**` case, one of the refused syntax cases (the others differ only in the object name; SDF's check marks are shown as `[ok]` and its crosses as `[x]`; the CLI log hides the account lines):

```
DEPLOY SUMMARY
Status: FAILED
Steps: 19/21 successful
Validation Results: 0 error(s), 1 warning(s)
SDF Errors: present
Role: Administrator
Project Name: hand-check-257
------------------------------------------------------------
[ok] Step 1: PROJECT_VALIDATION
[ok] Step 2: MANIFEST_VALIDATION
[ok] Step 3: DEPLOY_FILE_VALIDATION
[ok] Step 4: CONFIGURATION_VALIDATION
[ok] Step 5: CUSTOM_OBJECT_VALIDATION
[ok] Step 6: CUSTOM_OBJECT_VALIDATION --- customscript_bps12_s_exp (suitelet)
[ok] Step 7: FILE_VALIDATION
[ok] Step 8: FOLDER_VALIDATION
[ok] Step 9: TRANSLATION_IMPORT_VALIDATION
[ok] Step 10: TRANSLATION_REFERENCE_VALIDATION
[ok] Step 11: PREFERENCE_VALIDATION
[ok] Step 12: FLAG_VALIDATION
[ok] Step 13: ACP_SPECIFIC_VALIDATION
[ok] Step 14: PROJECT_ACCOUNT_VALIDATION
[ok] Step 15: ACCOUNT_SETTINGS_VALIDATION
[ok] Step 16: CUSTOM_OBJECT_ACCOUNT_VALIDATION
[ok] Step 17: CUSTOM_OBJECT_ACCOUNT_VALIDATION --- customscript_bps12_s_exp (suitelet)
[x] Step 18: BEGIN_DEPLOYMENT --- hand-check-257
[ok] Step 19: FILE_UPLOAD --- ~/FileCabinet/SuiteScripts/probe257/bps12_s_exp.js
[x] Step 20: CUSTOM_OBJECT_CREATION --- customscript_bps12_s_exp (suitelet)
[ok] Step 21: CIRCULAR_DEPENDENCY_VALIDATION
Issues by file:
1. ~/Objects/customscript_bps12_s_exp.xml (0 error(s), 1 warning(s))
  - WARNING: The project contains SuiteScript 2.0 script files. These scripts will stop working in NetSuite 2028.2. To ensure compatibility, convert these scripts to SuiteScript 2.1 as soon as possible.
ERROR: An error occurred during custom object creation.
Details: SuiteScript 2.0 entry point scripts must implement one script type function.
File: ~/Objects/customscript_bps12_s_exp.xml
Object: customscript_bps12_s_exp (suitelet)
```

Third round:

- **Refused, "SuiteScript 2.0 entry point scripts must implement one script type function."**: class expression, `let` in a `for` head, async function expression, generator function expression, optional call, optional computed member, array rest, array default, shorthand object destructuring assignment, `import` alone, `export` alone, and the 2.0 client script with an arrow function.
- **Deployed and ran** (Rhino: `promise undefined`, `toSource function`, result `1`): object destructuring assignment and declaration written in full. The 2.0 and 2.1 client script controls deployed.
- **Refused, `MODULE_DOES_NOT_EXIST`** (`Module does not exist: N/bogus.js`): the 2.1 client script with `N/bogus`.
- **Refused, `SUITESCRIPT_API_UNAVAILABLE_IN_DEFINE`**, with the stack at the call's line and column: `query.runSuiteQL`, `https.get`, `search.lookupFields`, `file.load`, `config.load` and `currency.exchangeRate`; and `log.audit`, `log.error` and `log.emergency` ("All SuiteScript API Modules are unavailable while executing your define callback.").

## Explanation

**The syntax kinds.** NetSuite reads a 2.0 or 2.x entry script with Rhino when it creates the script record, and refuses the record when Rhino cannot parse the file. Rhino parses array destructuring and destructuring assignment, and object destructuring written in full (`{ a: a }`), and runs them. What it refuses is the shorthand `{ a }`, in a declaration or an assignment, and a rest element or a default value in a declaration's array pattern; [es2015-syntax-in-2-0-entry](es2015-syntax-in-2-0-entry.md) tested object destructuring only in its shorthand form. Rest elements and default values in other patterns were not tested. A 2.0 client script is read the same way: its record was refused for an arrow function, the only kind tried there. It also parses `import()` and `import.meta`: they fail only when their line runs, so a file with one is runnable until that line is reached. Checking "Execute SuiteScript 2.0 Server Scripts as 2.1" does not change record creation: the arrow-function file was refused with the preference checked. Setting "Execute SuiteScript 2.x Server Scripts as" to 2.1 does not change it for a 2.x file either (eighth round). So for the other kinds the claim "NetSuite cannot create a script record" ([es2015-syntax-in-2-0-entry](es2015-syntax-in-2-0-entry.md)) holds, and holds whatever either preference says.

**Dependencies.** NetSuite evaluates the entry script's `define` dependencies when it creates the record, so a dependency that does not exist under the file's version refuses the record. `N/llm` under 2.x is the 2.1-only case; `N/types` does not exist as a `define` dependency at all.

**`define` shapes.** A file with two `define` calls is accepted at every step and runs the first one: Oracle's MULTIPLE_DEFINE_CALLS upload error did not happen. A top-level `require` with no `define` gives NetSuite no entry point, so the record is refused, as for a file that returns no entry point of its type.

**Tags with no value.** An empty `@NApiVersion` or `@NScriptType` is refused on upload and at record creation. SDF reads an empty `@NApiVersion` as no tag (1.0) until the object has a `defaultfunction`, then refuses it as invalid.

**Module scope.** NetSuite runs the `define` callback when it creates the record, and most of the API is unavailable there: an uncaught `record.create`, `search.create`, `query.runSuiteQL`, `https.get`, `search.lookupFields`, `file.load`, `config.load`, `currency.exchangeRate`, `runtime.getCurrentUser()`, `runtime.envType`, `format.format` and every `log` method (`debug` through `N/log` or the global, `audit`, `error`, `emergency`) each refuse the record. Every governed call tried at record creation, one from each of seven modules, was refused. `record.load` and `getRange` were not reached: an earlier call on their line failed first. Its message says all modules are unavailable, but two members work: `runtime.getCurrentScript()` and `search.createColumn()`, the same two [module-scope-runtime-calls](module-scope-runtime-calls.md) found working when a file is loaded later. So the message is not the whole truth, and a member not tested here may work too. A call inside `try` does not refuse the record, and a governed call there still fails every time it runs: the `define` callback has no governance (as in [module-scope-search-call](module-scope-search-call.md)). So a governed call at an entry script's module scope makes the file unrunnable either way: refused at record creation, or, if creation lets it through, thrown as the file loads on every run ([module-scope-record-calls](module-scope-record-calls.md)). The same holds for a library the entry script lists as a dependency, since its module scope runs then too. A library loaded later, inside an entry point, is not affected ([module-scope-calls-lazy-library](module-scope-calls-lazy-library.md)).

**Libraries.** SDF uploads a library whose header NetSuite would refuse, so the failure appears only when an entry script that depends on it is deployed. Listing a library as a `define` dependency is not the problem: a library whose API calls are all inside functions is a working dependency of a scheduled script and a Suitelet, in the shape swc compiles to. What refuses the record is an API call at the library's module scope, in either shape, with or without `typeof`, for a scheduled script as for a Suitelet, and also when the library is only a dependency of a dependency: NetSuite runs the module scope of every file in the entry script's `define` dependency tree when it creates the record. What runs is what counts, not what is written there: a function defined at module scope is harmless until it is called, and a module-scope call to a local function (`const startup = logProps(...)`) runs the API calls inside it, which refuses the record the same way. A local function called at module scope that only builds objects (`cons.INITIALIZE()`) is harmless.

**Enum reads.** Reading an enum at module scope works for `search.Summary`, `search.Sort`, `format.Timezone`, `https.Method` and `serverWidget.FieldType`, but `record.Type` refuses a 2.1 script record, and works under 2.0. So an enum read is not always safe, and the 2.0 result does not carry over to 2.1. `error.create` at module scope works.

**Entry points on `exports`.** `z_ss_fn` and `z_sl_fn` return nothing from the `define` callback: they list `exports` as a dependency and set the entry point on it, as swc's and TypeScript's AMD output do. Both script records were created and the Suitelet ran, so NetSuite reads entry points from `exports` too, and a rule that looks only at the returned object must not report such a file as having none.

**Other engines and client scripts.** A 2.0 entry script is refused for a module-scope `record.create` or `log.debug`, like a 2.1 one, but reads `record.Type` fine. The engine is the entry script's: a library tagged 2.1 ran on SuiteScript 2.0 under a 2.x Suitelet, and there its module-scope `record.create` worked and the record was created. So a library's module-scope call fails only under a 2.1 entry script, whatever the library's own tag. A client script is refused for a module-scope `record.create`, its own or a dependency's, the same way as a Suitelet; with the 2.0 arrow function and the 2.1 unknown `N/` module above, client scripts behave like server scripts at record creation in every case tried.

**`module.exports`.** A 2.1 Suitelet that sets its entry point on `module.exports` and returns nothing was created and ran, like one that uses `exports`.

**The 2.x preference.** "Execute SuiteScript 2.x Server Scripts as" set to 2.1 changes the engine a 2.x server script runs on (Graal), but not how NetSuite creates its record: it still reads the file with Rhino, so ECMAScript 2015+ syntax and a 2.1-only module refuse a 2.x script record under either setting, and so does an arrow function in a 2.x client script. A module-scope `record.Type` read in a 2.x script works under either setting.

**2.x entry scripts and module ids.** An AMD module id, a top-level `require` in place of `define`, and no entry point each make NetSuite refuse a 2.x Suitelet the same way as a 2.1 one, with the 2.x form of the message; the 2.x control shows the refusal is the shape, not the tag. A module id equal to the file's own path, with or without the leading `/`, is refused too: NetSuite finds no script type function whatever the id says.

## Decision

These parts are unrunnable in a file that declares `@NScriptType`, and move to new rules in `minimal`:

- `noSuiteScript20SyntaxError`: the syntax kinds refused above and in [es2015-syntax-in-2-0-entry](es2015-syntax-in-2-0-entry.md), in an entry script tagged 2.0 or 2.x, client scripts included (maintainer decision: the client script was refused for an arrow function by the same parser). `noModernSyntaxInSuiteScript20` keeps the rest in `recommended`: libraries, scripts whose type is only implied, rest elements and default values in the patterns not tested (unverified), and `import()`/`import.meta`. It no longer reports array destructuring, or object destructuring written in full, which run.
- `noSuiteScript21OnlyDependency`: a 2.1-only module as a `define` dependency of a server entry script tagged 2.0 or 2.x.
- `noUnknownModuleDependency`: `N/types` or an `N/` module that does not exist as a `define` dependency, in any file, client scripts included (a library throws when it loads).
- `requireDefineInScript`: a top-level `require` in a file that declares `@NScriptType`.
- `requireValidApiVersion` and `noUnsupportedScriptType`: a tag with no value, or a value NetSuite does not accept.
- `noApiCallInDefine`: an uncaught, unconditional use at a server script's module scope of any governed call (decided by the assistant on the maintainer's delegation, after the seven sampled were all refused with the same error whichever module: one mechanism, so [ADR 0016](../../adr/0016-minimal-reports-only-verified-unrunnable-files.md)'s one-mechanism amendment covers the calls not tried), `search.create`, `runtime.getCurrentUser()`, `runtime.envType`, `format.format`, a `log` method, or in a file tagged 2.1 a `record.Type` read (fifth round). The same uses in a client script are reported (sixth round, maintainer decision), and in a library (a file with no `@NScriptType` that returns no entry point names), since a 2.1 script that lists it as a dependency, directly or not, is refused (first, fourth and sixth rounds); a library's `record.Type` read is reported whatever its own tag, since the loading script picks the engine. A library loaded with `require` inside an entry point runs a governed call fine ([module-scope-calls-lazy-library](module-scope-calls-lazy-library.md)), but that is rare, and one loaded only by 2.0 or 2.x scripts (sixth round) is out of scope ([ADR 0004](../../adr/0004-assume-suitescript-2-1-only.md)): maintainer decision, recorded in [ADR 0016](../../adr/0016-minimal-reports-only-verified-unrunnable-files.md). A 2.0 or 2.x script itself is refused like a 2.1 one (sixth round), except for `record.Type`.
- `requireEntryPoint`, and `entryPoints` in `recommended`, skip a module that lists the `exports` dependency: its entry points are set on `exports`, which NetSuite reads (fourth round).
- `noAmdNameInScript`, `requireDefineInScript` and `requireEntryPoint` report 2.0 and 2.x scripts as well as 2.1 ones (seventh round), and `noAmdNameInScript` reports any module id, the file's own path included. `noAmdNameInScript` and `requireDefineInScript` report client scripts too: each refusal is NetSuite finding no script type function at record creation, verified for a client script in [client-recalc-entry-point](client-recalc-entry-point.md) (ADR 0016).
- `noSuiteScript20SyntaxError` and `noSuiteScript21OnlyDependency` report files tagged 2.x as well as 2.0, under either setting of "Execute SuiteScript 2.x Server Scripts as" (eighth round). Only an arrow function and `let` were tried under 2.x; the other kinds are reported there because NetSuite reads 2.0 and 2.x files with the same parser to create the record (ADR 0016, one-mechanism amendment). Likewise only `N/llm` was tried under 2.x; the other 2.1-only modules are reported there because each 2.0 refusal and the 2.x `N/llm` one is the same `MODULE_DOES_NOT_EXIST` from the loader NetSuite runs on Rhino for both (ADR 0016, one-mechanism amendment).
- Updated in #289: `noSuiteScript20SyntaxError` and `noModernSyntaxInSuiteScript20` no longer report `import` or `export`, or anything else in a file with either at its top level. NetSuite refused a 2.0 Suitelet with either as it was written, as tested above, but such a file is a source whose build decides the syntax NetSuite reads ([ADR 0017](../../adr/0017-lint-script-sources-never-build-output.md)).
- A module-scope call to a local function that calls the API (fifth round) is unrunnable too, but no rule follows calls into functions yet.

The `minimal` rules that check a `define` call look only at the file's first: NetSuite runs that one, and nothing was verified about a second. The originals keep the second.

`noMultipleDefine` stays `error` in `recommended`, out of `minimal`: the file runs, but NetSuite ignores what the second `define` returns, which ADR 0013 counts as silently doing nothing (maintainer decision after the fourth code review). The setup and cleanup lessons are in [automation.md](../automation.md).

## Cleanup

The eighth round left two Suitelet script records with their deployments and seven files in a recreated `probe257` folder; they were deleted the same ways as below, and the same searches returned 0. "Execute SuiteScript 2.x Server Scripts as" was set back to 2.0, and the General Preferences page showed 2.0 after a reload.

The seventh round left one Suitelet script record with its deployment and six files in a recreated `probe257` folder; they were deleted the same ways as below, and the same searches returned 0.

Every script record and deployment the deploys created was deleted, then every file in `/SuiteScripts/probe257/` and the folder itself, after each round; searches for the `bps12` prefix returned nothing afterwards. The third round left two Suitelet script records with their deployments and two client script records; the deployments were deleted with `N/record`, the script records by posting their edit forms with `delete=Delete`, the 26 files with `delete_media=Delete`, and the folder with `N/record`, after which searches for scripts, deployments and files with the prefix, and for the folder, returned 0. The sixth round left three Suitelet script records with their deployments and nine files in a recreated `probe257` folder; they were deleted the same ways, and the same searches returned 0. The fifth round left nine Suitelet script records with their deployments and 18 files in a recreated `probe257` folder; they were deleted the same ways, and the same searches returned 0. The fourth round left two script records (`z_ss_fn`, `z_sl_fn`), one deployment and nine files in a recreated `probe257` folder; they were deleted the same ways, and the same searches returned 0. "Execute SuiteScript 2.0 Server Scripts as 2.1" was unchecked again, and the General Preferences page showed it unchecked after a reload.
