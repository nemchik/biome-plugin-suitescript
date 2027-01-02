<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  A line comes from the title of its results page and from what cites the page. To change the
  groups or the text, edit scripts/evidence-index.ts. Then run `npm run build`
  and `npm run docs` and commit the result.
-->

# Verification results

What has been tested on the platform, one line per results page: its title, then the contradictions, rules and `src/lib` or `src/facts` modules (`.ts`) that cite it. Search it for an `N/` module, a method or a rule, then open the page: a claim is only as wide as its test.

## Module scope and entry points

- [client-recalc-entry-point](client-recalc-entry-point.md): Is `recalc` a SuiteScript 2.1 client entry point? (noAmdNameInScript, noInvalidEntryPoints, requireDefineInScript, requireEntryPoint, amd-name.ts, entry-point-findings.ts, inference.ts, require-instead-of-define.ts)
- [client-recalc-not-called](client-recalc-not-called.md): Is a returned `recalc` ever called in a SuiteScript 2.1 client script? (noInvalidEntryPoints, inference.ts)
- [client-validate-async](client-validate-async.md): An `async` `validateField`, `validateLine`, `validateInsert` or `validateDelete` is not awaited (requireClientValidateReturn)
- [client-validate-no-return](client-validate-no-return.md): `saveRecord` and `validateField` with no return statement (requireClientValidateReturn)
- [compiled-entry-point-shapes](compiled-entry-point-shapes.md): Which compiled TypeScript entry-point shapes and nested `define` calls NetSuite accepts (noMultipleDefine, noNestedDefineInScript, noRefusedModuleScopeCalls, noUnsupportedModuleInCustomTool, requireEntryPoint, biome-modules.ts, entry-point-findings.ts, extra-defines.ts)
- [entry-point-positional-params](entry-point-positional-params.md): Positional parameters on an entry point (noEntryPointPositionalParams)
- [module-scope-calls-2-0](module-scope-calls-2-0.md): In a new 2.0 or 2.x Suitelet, `search.create()` at module scope is refused, and `getCurrentUser()`, `envType` and `format.format()` are accepted; `getCurrentUser()` is accepted in a 2.0 or 2.x client script (C-011)
- [module-scope-calls-lazy-library](module-scope-calls-lazy-library.md): Governed calls at a lazily loaded library's module scope (C-011, noModuleScopeApiCalls, noRefusedModuleScopeCalls)
- [module-scope-conditions-and-constructors](module-scope-conditions-and-constructors.md): A refused use at module scope refuses the script record when it runs: inside a true condition or a constructor, but not in a false condition or a class nobody constructs
- [module-scope-parameter-and-cache](module-scope-parameter-and-cache.md): `getParameter()` and `cache.getCache()` at module scope (C-011, C-019, noModuleScopeInit, noRefusedModuleScopeCalls, module-scope.ts)
- [module-scope-parameter-and-cache-2-0](module-scope-parameter-and-cache-2-0.md): In a new 2.0 or 2.x Suitelet, `cache.getCache()` at module scope is refused and `getParameter()` is accepted (C-011, C-019, noModuleScopeInit, noRefusedModuleScopeCalls, module-scope.ts)
- [module-scope-record-calls](module-scope-record-calls.md): `record.create` and `record.load` at module scope (C-011, C-019, noModuleScopeApiCalls, noRefusedModuleScopeCalls)
- [module-scope-runtime-calls](module-scope-runtime-calls.md): `runtime` and `search.createColumn` at module scope (C-011, C-019, noModuleScopeApiCalls, noModuleScopeInit)
- [module-scope-search-call](module-scope-search-call.md): A search at module scope (C-011, noModuleScopeApiCalls, noRefusedModuleScopeCalls)
- [named-factory-entry-scripts](named-factory-entry-scripts.md): Does NetSuite refuse a script record whose `define` is given a named factory with no entry point? (noInvalidEntryPoints, requireEntryPoint, entry-point-findings.ts)
- [named-factory-module-scope](named-factory-module-scope.md): In a 2.1 Suitelet, `search.create()` at the module scope of a `define` callback given by name is refused (C-011)
- [unrunnable-entry-scripts](unrunnable-entry-scripts.md): Which entry-script mistakes NetSuite refuses: upload, script record and run (C-011, noAmdNameInScript, noEntryPointPositionalParams, noInvalidEntryPoints, noModernSyntaxInSuiteScript20, noModuleScopeApiCalls, noModuleScopeInit, noMultipleDefine, noRefusedModuleScopeCalls, noStackInResponse, noSuiteScript20SyntaxError, noSuiteScript21OnlyDependency, noUnknownModuleDependency, noUnsupportedScriptType, requireClientValidateReturn, requireDefineInScript, requireEntryPoint, requireValidApiVersion, classify.ts, entry-point-findings.ts, entry-point-lookup.ts, entry-points.ts, modern-syntax.ts, module-scope.ts, require-instead-of-define.ts, script-types.ts, suitescript-21-only.ts, unknown-modules.ts)

## `define`, `require` and module loading

- [amd-module-loading](amd-module-loading.md): AMD module loading: named `define`, `.js` dependency paths, generators and `Symbol.iterator` (C-051, noAmdName, noAmdNameInScript, noDynamicModulePath, noModuleExtensions, amd-name.ts)
- [custom-tool-modules](custom-tool-modules.md): Which of `N/http`, `N/https`, `N/llm` and `N/sftp` can a custom tool script load? (C-053, noUnsupportedModuleInCustomTool, noWrongScriptTypeModules, module-script-types.ts, wrong-script-type-modules.ts)
- [define-async-callback](define-async-callback.md): NetSuite refuses a 2.1 Suitelet whose `define` callback is `async` or a generator
- [define-list-any-factory](define-list-any-factory.md): NetSuite loads the modules in a `define` list whatever the factory is (noSuiteScript21OnlyDependency, noUnknownModuleDependency, noUnsupportedModuleInCustomTool, noWrongScriptTypeModules, define.ts, suitescript-21-only.ts, unknown-modules.ts, wrong-script-type-modules.ts)
- [define-list-in-variable](define-list-in-variable.md): In a 2.1 Suitelet with a factory given by name, NetSuite treats a `define` module list held in a variable like an inline one: a missing module and `search.create()` at module scope are refused
- [define-list-wrong-script-type](define-list-wrong-script-type.md): In a `define` list, `N/error` in a 2.1 or 2.x client script, and `N/currentRecord` or `N/ui/dialog` in a 2.1 Suitelet, are accepted, and `N/task` in a 2.1 client script is refused (C-055, C-065)
- [library-load-define-shapes](library-load-define-shapes.md): Which `define()` shapes load as a library (noMultipleDefine, requireDefine, classify.ts)
- [library-load-tags-and-modules](library-load-tags-and-modules.md): A library with a bad header tag or a missing `N/` module (noUnknownModuleDependency, noUnsupportedScriptType, requireValidApiVersion, api-version-tag.ts, script-type-tag.ts, script-types.ts, unknown-modules.ts)
- [n-plugins-modules](n-plugins-modules.md): The `N/plugins/*` modules do not exist, so listing one in `define` makes a Suitelet, a library or a running Custom GL Lines plug-in unrunnable (noUnknownModuleDependency, noUnknownModules, requireScriptType, script-types.ts, unknown-modules.ts)
- [n-types-load](n-types-load.md): `N/types` at run time (noUnknownModuleDependency, noUnknownModules)
- [require-n-module-js-extension](require-n-module-js-extension.md): A built-in module named with `.js` loads only sometimes, and one of its two names then gives nothing (C-051, noModuleExtensions, noUnknownModuleDependency, noUnknownModules, unknown-modules.ts)
- [require-single-name](require-single-name.md): `require("x.js")` finds a module only if it was loaded under that exact name (noModuleExtensions)
- [suitescript-2-1-only-modules](suitescript-2-1-only-modules.md): `N/pgp` and `N/crypto/random` in a SuiteScript 2.0 server script (noSuiteScript21OnlyDependency, noSuiteScript21OnlyModule, suitescript-21-only.ts)
- [umd-define-amd](umd-define-amd.md): `define.amd` is truthy in a server script, so a UMD wrapper takes its AMD branch (noUnknownModuleDependency, global-checks.ts)

## JSDoc tags, script types and SDF

- [apiversion-invalid-value](apiversion-invalid-value.md): An entry script with an invalid `@NApiVersion` value: upload, script record and SDF (requireApiVersion, requireValidApiVersion, api-version-tag.ts)
- [apiversion-tag-in-library-body](apiversion-tag-in-library-body.md): Where NetSuite reads `@NApiVersion` in a library, and what an in-body tag does (noModernSyntaxInSuiteScript20, noOldApiVersion, requireApiVersion, requireValidApiVersion, api-version-tag.ts, module-scope.ts, tags.ts)
- [custom-gl-plugin-21](custom-gl-plugin-21.md): A SuiteScript 2.1 Custom GL Lines plug-in runs and adds lines (C-033, requireScriptType, script-types.ts)
- [missing-apiversion-tag](missing-apiversion-tag.md): An entry script with no `@NApiVersion` tag: upload, script record and SDF (requireApiVersion, requireValidApiVersion, api-version-tag.ts)
- [missing-scripttype-tag](missing-scripttype-tag.md): A 2.1 entry script with no `@NScriptType` tag: upload, script record and SDF (requireScriptType)
- [nscripttype-value-case](nscripttype-value-case.md): `@NScriptType` value case, and the 2.1 script types NetSuite accepts, in SDF and the File Cabinet (C-033, C-041, noUnsupportedScriptType, requireEntryPoint, requireScriptType, entry-point-findings.ts, script-type-tag.ts, script-types.ts, tags.ts)
- [script-record-api-version](script-record-api-version.md): How a script record gets its API version, and when it changes (noModernSyntaxInSuiteScript20, noOldApiVersion, requireApiVersion, tags.ts)
- [sdf-role-and-deployment-xml](sdf-role-and-deployment-xml.md): What SDF validation accepts in role, record type and script deployment XML (C-060)
- [sdf-validate-tags](sdf-validate-tags.md): Tag-name case, `@NScriptType` value case, `@NApiVersion 1.0`, and 2.1 plug-in and SPA script types in SDF (C-033, C-034, C-041, noUnsupportedScriptType, requireApiVersion, requireScriptType, tags.ts)
- [spa-client-script-type](spa-client-script-type.md): `@NScriptType SpaClientScript` on a single page application's client file (C-022, requireScriptType, script-types.ts)

## SuiteScript 2.0 and 2.1 engines, and language features

- [ecmascript-2025-sdf](ecmascript-2025-sdf.md): ECMAScript 2023 to 2025 written in a 2.1 file: SDF validation, deploy and run
- [ecmascript-level](ecmascript-level.md): ECMAScript level of a SuiteScript 2.1 server script (noSuiteScript20SyntaxError)
- [engine-20-to-21-switch](engine-20-to-21-switch.md): The account preference "Execute SuiteScript 2.0 Server Scripts as 2.1" (preferLibraryApiVersion)
- [engine-module-under-2-0-entry](engine-module-under-2-0-entry.md): Which engine runs a custom module loaded by a 2.0 entry script (preferLibraryApiVersion)
- [engine-tagged-2-0](engine-tagged-2-0.md): Which engine runs a module tagged `@NApiVersion 2.0` loaded by a 2.1 script (preferLibraryApiVersion)
- [engine-untagged](engine-untagged.md): Which engine runs an untagged custom module loaded by a 2.1 script (preferLibraryApiVersion)
- [es2015-syntax-in-2-0-entry](es2015-syntax-in-2-0-entry.md): ES2015+ syntax in a 2.0 or 2.x entry script: upload, script record, deploy and run (C-026, noModernSyntaxInSuiteScript20, noSuiteScript20SyntaxError, modern-syntax.ts)
- [global-tostring](global-tostring.md): The global `toString()` and `instanceof` on SuiteScript objects (C-015)
- [json-parse-invalid](json-parse-invalid.md): `JSON.parse` of invalid JSON in a SuiteScript 2.1 server script (noInvalidJsonLiteral)
- [reserved-word-property](reserved-word-property.md): Reserved words as property names in a SuiteScript 2.1 server script (C-027)
- [rhino-leftovers](rhino-leftovers.md): Rhino-only error properties and non-ISO `new Date` strings in a SuiteScript 2.1 server script
- [strict-mode](strict-mode.md): Strict mode without `'use strict'` in a SuiteScript 2.1 server script (C-030)
- [to-source](to-source.md): `toSource()` in a SuiteScript 2.1 server script (noToSource)

## `log` and `util` globals, `N/log`

- [client-globals-and-record-id](client-globals-and-record-id.md): `log` and `util` globals and `currentRecord.id` in a client script (C-001, noMissingModules, noToSource)
- [client-log-form-level](client-log-form-level.md): `N/log` in a client script attached to a form, and deployed at the record level (noClientLog)
- [globals-log-util](globals-log-util.md): `log` and `util` are globals without loading `N/log` or `N/util` (C-001, noMissingModules)
- [globals-log-util-entry-points](globals-log-util-entry-points.md): `log` and `util` in every User Event and Map/Reduce entry point and in a Workflow Action script (C-001, noMissingModules)
- [globals-log-util-mapreduce](globals-log-util-mapreduce.md): `log` and `util` are globals in a Map/Reduce script, and rebinding them hides the global and breaks nothing (C-001, noMissingModules)
- [globals-log-util-scheduled](globals-log-util-scheduled.md): `log` and `util` are globals in a Scheduled script, and rebinding them hides the global and breaks nothing (C-001, noMissingModules)
- [globals-log-util-suitelet](globals-log-util-suitelet.md): `log` and `util` are globals in a Suitelet too (C-001, noMissingModules)
- [globals-log-util-userevent](globals-log-util-userevent.md): `log` and `util` are globals in a User Event script, and rebinding them hides the global and breaks nothing (C-001, noMissingModules)
- [globals-shadowing](globals-shadowing.md): Binding `N/log` to `util` and `N/util` to `log` (C-001)
- [globals-shadowing-client](globals-shadowing-client.md): Rebinding `log` or `util` in a client script hides the global and breaks nothing (C-001)
- [globals-shadowing-suitelet](globals-shadowing-suitelet.md): Rebinding `log` or `util` in a Suitelet hides the global and breaks nothing (C-001)
- [log-blank-title](log-blank-title.md): A blank log title is stored as "Untitled" by every log method, in both call forms (C-050, requireLogTitle)
- [log-title-length](log-title-length.md): A log title over 99 characters is cut to 99, and a left-out title takes in the details (C-050, preferLogDetails, requireLogTitle)

## Browser and Node globals on the server, `URL`

- [server-alert-call](server-alert-call.md): What `alert`, `confirm`, `prompt` and `print` do in a server script (noUnavailableServerGlobals)
- [server-console](server-console.md): `console` does not exist in a server script (noUnavailableServerGlobals)
- [server-dialog-calls](server-dialog-calls.md): `N/ui/dialog` in a RESTlet shows nothing, does not throw and returns no Promise (C-055, noWrongScriptTypeModules)
- [server-globals](server-globals.md): Browser and Node globals that do not exist in a server script (global-checks.ts)
- [server-globals-browser-node](server-globals-browser-node.md): Which browser and Node globals a RESTlet lacks (noMissingModules, noUnavailableServerGlobals, entry-point-findings.ts)
- [server-globals-browser-node-suitelet](server-globals-browser-node-suitelet.md): Which browser and Node globals a Suitelet lacks (noMissingModules, noUnavailableServerGlobals)
- [url-constructors](url-constructors.md): `new URL` and `new URLSearchParams` in a RESTlet (C-058, noUnavailableServerGlobals)
- [url-constructors-suitelet](url-constructors-suitelet.md): `new URL` and `new URLSearchParams` in a Suitelet (C-058, noUnavailableServerGlobals)
- [url-host-regex](url-host-regex.md): A regular expression and `encodeURIComponent` in place of `URL` and `URLSearchParams`, in a RESTlet (C-058)
- [url-host-regex-suitelet](url-host-regex-suitelet.md): A regular expression and `encodeURIComponent` in place of `URL` and `URLSearchParams`, in a Suitelet (C-058)

## Promises on the server

- [server-promise-members](server-promise-members.md): Which `N/` module functions carry a `.promise` member in a SuiteScript 2.1 server script (C-043, C-049, C-055, noUnsupportedServerPromise, noWrongScriptTypeModules, server-promise-members.ts)
- [server-promise-members-mapreduce](server-promise-members-mapreduce.md): Which `N/` module functions carry a `.promise` member in a SuiteScript 2.1 Map/Reduce script (C-043, C-049, C-055, noUnsupportedServerPromise, noWrongScriptTypeModules)
- [server-promise-members-scheduled](server-promise-members-scheduled.md): Which `N/` module functions carry a `.promise` member in a SuiteScript 2.1 Scheduled script (C-043, C-049, C-055, noUnsupportedServerPromise, noWrongScriptTypeModules)
- [server-promise-members-suitelet](server-promise-members-suitelet.md): Which `N/` module functions carry a `.promise` member in a SuiteScript 2.1 Suitelet (C-043, C-049, C-055, noUnsupportedServerPromise, noWrongScriptTypeModules)
- [server-promises](server-promises.md): Promise APIs of modules Oracle does not list, in a SuiteScript 2.1 server script (C-043, noUnsupportedServerPromise)
- [server-promises-modules](server-promises-modules.md): Promise APIs of `N/file`, `N/email` and `N/render` in a SuiteScript 2.1 server script (C-043, noUnsupportedServerPromise)
- [server-promises-other-modules](server-promises-other-modules.md): Promise APIs of `N/action`, `N/dataset`, `N/documentCapture`, `N/machineTranslation` and `N/currentRecord` in a SuiteScript 2.1 server script (C-043, C-055, noUnsupportedServerPromise, noWrongScriptTypeModules, requireOptions)
- [server-promises-record](server-promises-record.md): `N/record` promise APIs in a SuiteScript 2.1 server script (C-043, noUnsupportedServerPromise)

## Dates and locales, `N/format`

- [date-locale-string](date-locale-string.md): `toLocaleDateString`, `toLocaleString` and `toLocaleTimeString` in a SuiteScript 2.1 server script (C-028, noServerLocaleDateString)
- [format-parse-locale-methods](format-parse-locale-methods.md): The locale methods of a `Date` from `format.parse` use the server's locale and zone (C-028, noServerLocaleDateString)
- [format-parse-timezone](format-parse-timezone.md): What `format.parse` with a `timezone` returns, and how the result renders on the server (C-028, noServerLocaleDateString)
- [server-locale-date](server-locale-date.md): `Date` locale methods and `Intl` in a 2.0 and a 2.1 RESTlet (C-028, noServerLocaleDateString)
- [server-locale-timezone](server-locale-timezone.md): Which time zone the `Date` locale methods use in a SuiteScript 2.1 server script (C-028, noServerLocaleDateString)

## Errors

- [error-serialisation](error-serialisation.md): What `JSON.stringify` keeps of an error (noErrorStringify, noStackInResponse)
- [error-string-forms](error-string-forms.md): A NetSuite error turned into a string carries its stack in a RESTlet, a plain error does not (noStackInResponse)
- [suitelet-write-error](suitelet-write-error.md): What a Suitelet writes when it writes a caught SuiteScriptError (noStackInResponse)

## `N/crypto`, `N/certificate`

- [certificate-signing](certificate-signing.md): Signing and verifying with a real certificate: SHA-1 against SHA-256 (noWeakHash)
- [crypto-api-secret](crypto-api-secret.md): Crypto calls with a real API secret, and `createSecretKey` options (C-006, C-040, noSecretKeyGuidAndSecret, noStringCryptoKey, noWeakHash)
- [crypto-decipher-without-iv](crypto-decipher-without-iv.md): `crypto.createDecipher` without `iv` returns a decipher that cannot decrypt (C-066)
- [crypto-hashalg](crypto-hashalg.md): `crypto.HashAlg` members and `createHash` with MD5 and SHA-1 (C-008, noInvalidEnumMember, noWeakHash)
- [crypto-hmac-algorithms](crypto-hmac-algorithms.md): `crypto.createHmac`, ciphers and certificate signers with MD5, SHA-1 and string keys (noStringCryptoKey, noWeakHash, requireOptions)

## `N/https`

- [https-blocked-headers](https-blocked-headers.md): Headers Oracle lists as discarded from an `N/https` request, through `https.requestSuitelet` (C-016, C-048, noBlockedHttpsHeader)
- [https-default-content-type](https-default-content-type.md): The default `Content-Type` of `https.post` (C-005)
- [https-get-headers-chunked](https-get-headers-chunked.md): A Transfer-Encoding header set on an `https.get` request (noBlockedHttpsHeader)
- [https-get-headers-harmless](https-get-headers-harmless.md): Headers Oracle lists as discarded from an `https.get` request: Connection, JSESSIONID, Trailer, Upgrade and Via (C-048, noBlockedHttpsHeader)
- [https-get-headers-host-length](https-get-headers-host-length.md): Host and Content-Length headers set on an `https.get` request (noBlockedHttpsHeader)
- [https-plain-http-url](https-plain-http-url.md): `N/https` refuses an `http://` URL with `SSS_INVALID_URL` (C-054, noPlainHttpUrl, requireOptions)
- [https-post-no-body](https-post-no-body.md): In a 2.1 Suitelet and client script, `https.post()` to a host that does not resolve throws `SSS_UNKNOWN_HOST` without a `body` too, not a missing-argument error (C-064)
- [https-post-put-delete-headers](https-post-put-delete-headers.md): Headers Oracle lists as discarded from `https.post`, `https.put` and `https.delete` requests (C-048, noBlockedHttpsHeader)
- [https-post-put-no-body](https-post-put-no-body.md): `https.post` and `https.put` without a `body` are not refused, plain or `.promise`: the host answers as it does with one (C-064)
- [https-request-headers-chunked](https-request-headers-chunked.md): A Transfer-Encoding header set on an `https.request` request (noBlockedHttpsHeader)
- [https-request-headers-harmless](https-request-headers-harmless.md): Headers Oracle lists as discarded from an `https.request` request: Connection, JSESSIONID, Trailer, Upgrade and Via (C-048, noBlockedHttpsHeader)
- [https-request-headers-host-length](https-request-headers-host-length.md): Host and Content-Length headers set on an `https.request` request (noBlockedHttpsHeader)
- [https-request-suitelet](https-request-suitelet.md): What `https.requestSuitelet` accepts from a RESTlet (C-016, noDeprecatedMember, requireOptions)
- [https-securestring-hash](https-securestring-hash.md): `SecureString.hash` and `hmac` with MD5 and SHA-1, `https.HashAlg`, and `hmac` key types (C-032, C-040, noWeakHash)

## `N/query` and SuiteQL

- [query-column-field-and-formula](query-column-field-and-formula.md): `N/query` refuses a column with both `fieldId` and `formula` (C-061, noQueryColumnFieldAndFormula, requireQueryOptions)
- [query-condition-sort-formula-type](query-condition-sort-formula-type.md): `N/query` needs a `type` with every `formula`, and an `operator` in every condition (C-061, C-062, C-063, requireQueryOptions)
- [query-type-members](query-type-members.md): `query.Type.SALES_ORDER` and `ORDERS_AND_RETURNS` exist, and which members `query.Type` has under 13 transaction permissions (C-032, noInvalidEnumMember)
- [query-type-members-administrator](query-type-members-administrator.md): `query.Type` has 461 members for an Administrator in a browser, and lacks 109 that the type definitions list (C-032, noInvalidEnumMember)
- [query-type-members-more](query-type-members-more.md): Which members `query.Type` has under 43 transaction, entity and item permissions (C-032, noInvalidEnumMember)
- [suiteql-fetch-union](suiteql-fetch-union.md): SuiteQL `FETCH FIRST` after `UNION`, `UNION ALL`, `INTERSECT` and `MINUS` (C-042, noSuiteQLFetchAfterUnion, noSuiteQLLimit)
- [suiteql-fetch-union-more](suiteql-fetch-union-more.md): SuiteQL `FETCH FIRST` after a set operator: `WITH`, parentheses, `ORDER BY`, paged and other forms (C-042, noSuiteQLFetchAfterUnion)
- [suiteql-offset-paged](suiteql-offset-paged.md): SuiteQL `OFFSET` in `query.runSuiteQLPaged` (C-042, noSuiteQLOffset)
- [suiteql-offset-params](suiteql-offset-params.md): SuiteQL `OFFSET` in `query.runSuiteQL`: bound, and in a subquery (C-042, noSuiteQLOffset)
- [suiteql-paged-order-by](suiteql-paged-order-by.md): `query.runSuiteQLPaged` without a unique `ORDER BY`: duplicate or missing rows (requireOrderByForPagedSuiteQL)
- [suiteql-rownum-paging](suiteql-rownum-paging.md): Paging SuiteQL with a nested `ROWNUM` subquery (C-042, noSuiteQLOffset)
- [suiteql-syntax](suiteql-syntax.md): SuiteQL row limits, `WITH` and alias case (C-042, noSuiteQLLimit, noSuiteQLOffset)
- [suiteql-transaction-lines](suiteql-transaction-lines.md): `mainline` on `TransactionLine`, and `BUILTIN.DF()` with `DISTINCT` and `GROUP BY`, in SuiteQL (C-021, C-023)

## `N/search`

- [lookup-fields-transaction-columns](lookup-fields-transaction-columns.md): `search.lookupFields` refuses `subtotal`, `taxamountoverride` and `createddate` on a transaction (noRecordLoadForLookup)
- [lookup-fields-transaction-types](lookup-fields-transaction-types.md): `search.lookupFields` refuses the same 18 body fields on eleven transaction types (C-057, noRecordLoadForLookup)
- [script-note-read](script-note-read.md): Can a RESTlet read `scriptnote`, the execution log? (C-017)
- [search-createcolumn-string](search-createcolumn-string.md): `search.createColumn` with a field id in place of its options object (C-044, noPositionalCreateColumn, noPositionalOptions, requireEachReturn)
- [suiteql-type-in-search](suiteql-type-in-search.md): A SuiteQL abbreviation as the type of `search.create` (C-012, noSuiteQLTypeInSearch)

## `N/record`

- [address-subrecord-commit](address-subrecord-commit.md): `commit()` on a dynamic-mode address subrecord of a contact (noSubrecordCommit)
- [client-record-load](client-record-load.md): `record.load` in a client script (C-025)
- [client-record-save](client-record-save.md): `record.save`, `submitFields` and `delete` in a client script (C-025)
- [record-decimal-trailing-zeros](record-decimal-trailing-zeros.md): `record.setValue` with a number written with trailing zeros, in a SuiteScript 2.1 server script
- [record-decimal-trailing-zeros-saved](record-decimal-trailing-zeros-saved.md): `setValue(616.00)` saved and read back: 2.0 against 2.1
- [record-mode-mismatch](record-mode-mismatch.md): Standard-mode and dynamic-mode sublist calls on the wrong record (noMixedRecordMode)
- [record-sublist-line-index](record-sublist-line-index.md): Sublist line numbers, and a read past the last line (C-036, noFindLineGreaterThanZero, noOneBasedSublistLoop)
- [record-type-members](record-type-members.md): `record.Type` members at run time, against the type definitions (noInvalidEnumMember)
- [submit-fields-orders](submit-fields-orders.md): `record.submitFields` saves body fields of sales orders and purchase orders that the records reference says it cannot (C-052, noRecordLoadForFieldUpdate)
- [submit-fields-transaction-body](submit-fields-transaction-body.md): `record.submitFields` saves `trandate` and `shippingcost` on an estimate (C-052, noRecordLoadForFieldUpdate)
- [suitescript-1-methods](suitescript-1-methods.md): SuiteScript 1.0 method names on 2.1 objects, and `commit()`/`cancel()` on a subrecord (noSubrecordCommit, noSuiteScript1Api)

## Governance

- [governance-customer-writes](governance-customer-writes.md): Governance cost of creating, updating and deleting a customer (C-037, noRecordLoadForFieldUpdate)
- [governance-load-transaction](governance-load-transaction.md): Governance cost of loading a transaction and of `search.create` (C-037, noRecordLoadForFieldUpdate, noRecordLoadForLookup)
- [governance-lookup-fields](governance-lookup-fields.md): Governance cost of `search.lookupFields`, `record.load` and `record.submitFields` (C-037, noLookupInLoop, noRecordLoadForFieldUpdate, noRecordLoadForLookup, requireEachReturn)

## `N/ui/serverWidget`, Suitelet and RESTlet responses, `N/redirect`

- [custpage-prefix](custpage-prefix.md): The `custpage` prefix on UI objects added to a form (requireCustpagePrefix)
- [recordview-scalar-fields](recordview-scalar-fields.md): `recordView.viewItems` with a scalar `fields` (requireArrayOption)
- [redirect-parameter-prefix](redirect-parameter-prefix.md): Suitelet redirect parameters without the `custparam` prefix (C-007, requireServerResponseOptions)
- [restlet-string-return](restlet-string-return.md): What a SuiteScript 2.0 and a 2.1 RESTlet send for a returned string (C-029, noRestletStringReturn)
- [serverwidget-button-no-client-script](serverwidget-button-no-client-script.md): On a form with no client script, a button's `functionName` does nothing visible, and throws a ReferenceError in the console
- [serverwidget-client-script-conflict](serverwidget-client-script-conflict.md): Not settled: whether `clientScriptFileId` and `clientScriptModulePath` conflict (noConflictingClientScriptProps)
- [serverwidget-client-script-conflict-real-file](serverwidget-client-script-conflict-real-file.md): Setting both `clientScriptFileId` and `clientScriptModulePath` throws `PROPERTY_VALUE_CONFLICT`, in either order
- [serverwidget-options](serverwidget-options.md): `serverWidget` requires `addButton` `id` and `addSecretKeyField` `restrictToScriptIds`, and `FieldType.DATETIME` exists but is rejected (C-003, C-004, noInvalidEnumMember, noUnsupportedServerWidgetFieldType, requireServerWidgetOptions)
- [suitelet-blocked-header-control](suitelet-blocked-header-control.md): A Suitelet cannot set `Server`: the refusal comes back as `SSS_INVALID_HEADER` (C-018, noBlockedResponseHeader)
- [suitelet-hsts-header](suitelet-hsts-header.md): A Suitelet cannot set `Strict-Transport-Security`; NetSuite sends its own (C-018, noBlockedResponseHeader)
- [suitelet-set-cookie](suitelet-set-cookie.md): A Suitelet can set `Set-Cookie`, and the browser stores the cookies (noInsecureCookie)

## `N/util`

- [util-each](util-each.md): `util.each`
- [util-extend](util-extend.md): `util.extend`
- [util-isobject](util-isobject.md): `util.isObject` (C-013)
- [util-nanotime](util-nanotime.md): `util.nanoTime` (C-010)
- [util-type-checks](util-type-checks.md): N/util type checks (`isArray`, `isString`, `isNumber`, `isBoolean`, `isFunction`, `isAsyncFunction`, `isDate`, `isRegExp`) (C-009, C-014)

## Type definitions against run time

- [module-enum-entries](module-enum-entries.md): Names and values of enums in `N/error`, `N/format/i18n`, `N/query`, `N/record`, `N/recordContext`, `N/runtime` and `N/workbook` (C-032, noInvalidEnumMember)
- [module-enum-entries-writing](module-enum-entries-writing.md): Values of `action.ALL_QUALIFIED_INSTANCES`, `sftp.Sort` and the `N/sftp` constants (C-032)
- [module-member-gaps](module-member-gaps.md): Module members Oracle documents and the type definitions lack (C-031, C-032)

## Other modules and topics

- [accepted-without-option-used-later](accepted-without-option-used-later.md): A search column without `name` and a limiting filter without `sortBys` throw when they are used; a section without `children`, a measure sort without `selector` and a dimension selector without `dimension` do not (C-066, C-067)
- [before-submit-record-reload](before-submit-record-reload.md): In `beforeSubmit` of a custom record or a task, loading the record being saved does not affect the save; saving, `submitFields` or deleting it there makes the save fail or loses the change
- [client-script-server-modules](client-script-server-modules.md): NetSuite refuses a 2.1 client script that lists a server-only module in `define`, except `N/dataset`, `N/workbook` and `N/error` (noWrongScriptTypeModules)
- [currency-formatter-locale](currency-formatter-locale.md): `getCurrencyFormatter` of `N/format/i18n` works with `locale` alone, and refuses `currency` and `locale` together (C-068, C-074)
- [datastore-query-operators](datastore-query-operators.md): `N/dataStore` refuses the operators tried that Oracle does not list (`$nin`, `$not`, `$nor`, `$regex`, `$size`, `$all`, `$type`, `$push`), when the call runs
- [email-send-scalar-cc](email-send-scalar-cc.md): `email.send` with a scalar `cc` or `bcc` (requireArrayOption)
- [event-subscriber-entry-point](event-subscriber-entry-point.md): SDF deploys an event subscriber that returns `handler` instead of `handle`, but the script fails when its event comes (requireEntryPoint, entry-point-findings.ts, script-types.ts)
- [file-create-name-traversal](file-create-name-traversal.md): `file.create` with a path in `name` (C-047, noRequestDrivenAccess)
- [get-permission-record-type](get-permission-record-type.md): `getPermission` with a record type's name in place of a permission key (C-059)
- [require-options-missing](require-options-missing.md): A missing required option throws, except `params` of `url.format` (C-056, requireOptions)
- [require-options-missing-certificates](require-options-missing-certificates.md): `N/crypto/certificate` refuses a call without any one of its required options, with `SSS_MISSING_REQD_ARGUMENT`
- [require-options-missing-more](require-options-missing-more.md): Of 71 calls without one required option in 17 modules, 61 are refused and 7 accepted (`error.create`, `search.createColumn`, `crypto.createDecipher`, `N/format/i18n`) (C-066, C-068, C-069)
- [require-options-missing-workbook](require-options-missing-workbook.md): Of 97 calls without one required option in `N/dataset`, `N/datasetLink` and `N/workbook`, 73 are refused and 11 accepted (C-066, C-067, C-070)
- [require-options-missing-writing](require-options-missing-writing.md): Of 81 calls without one required option in `N/record`, `N/file`, `N/http`, `N/https`, `N/task`, `N/llm` and 11 more modules, 78 are refused and none accepted (C-072)
- [suitelet-runasrole-current-user](suitelet-runasrole-current-user.md): In a Suitelet with `runasrole`, `getCurrentUser().role` names the caller and `getPermission` reads the execution role, Administrator included
- [url-resolve-internal-pages](url-resolve-internal-pages.md): `url.resolveRecord` builds the pages of scripts and deployments, not of files, roles or saved searches (noHardcodedAccountUrls)
- [user-event-context-members](user-event-context-members.md): On custom records and a task, a user event has `form` and `request` only in `beforeLoad` and `oldRecord` only after it, and `isNew` is `false` for a record made as a copy
- [workbook-table-column-options](workbook-table-column-options.md): `workbook.createTableColumn` takes `conditionalFormats` (an array of formats, not required) and `condition` (a `TableColumnCondition`, not a `ConditionalFilter`) (C-067, C-070, C-071, C-073)
