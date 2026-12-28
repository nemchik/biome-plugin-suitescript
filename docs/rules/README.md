<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change a row, edit the rule's data at the end of src/rules/<name>.ts, or in
  scripts/rules/<name>.ts for a rule that still has that file (NATIVE_INFO in
  scripts/rule-sources.ts for a Biome rule). To change the text, edit scripts/rule-index.ts.
  Then run `npm run build` and `npm run docs` and commit the result.
-->

# Rules

Every rule in this plugin, by name. A rule's page has an example, the details and the sources it comes from.

- **Severity:** `error` when the code breaks, `warn` when it works but should not be done ([ADR 0013](../adr/0013-rule-severity-means-it-breaks-or-it-should-not-be-done.md)).
- **Preset:** the smallest preset that has the rule. `recommended` includes `minimal`, and `strict` includes `recommended`. An `opt-in` rule is in no preset, and its page says why: add it to `plugins` by name.

| Rule | Severity | Preset | Description |
| --- | --- | --- | --- |
| [`noAmdName`](noAmdName.md) | error | recommended | No module id as the first `define` argument in a library, a script with an implied type or a second `define` |
| [`noAmdNameInScript`](noAmdNameInScript.md) | error | minimal | A script with `@NScriptType` (server or client) gives its first `define` no module id (NetSuite refuses its script record, verified) |
| [`noAuthorizationHeaderInInternalRequest`](noAuthorizationHeaderInInternalRequest.md) | error | recommended | No `Authorization` header in `https.requestRestlet`/`requestSuitelet`/`requestSuiteTalkRest` |
| [`noBeforeSubmitRecordReload`](noBeforeSubmitRecordReload.md) | error | recommended | No `record.load`/`submitFields`/`delete` of `context.newRecord.id` inside `beforeSubmit` |
| [`noBlockedHttpsHeader`](noBlockedHttpsHeader.md) | error | recommended | No header that NetSuite discards from an `https.*` request (`Host`, `Content-Length`, ...) |
| [`noBlockedResponseHeader`](noBlockedResponseHeader.md) | error | recommended | No header NetSuite blocks on a Suitelet response (`Location`, `Server`, `Date`, ...) |
| [`noClientLog`](noClientLog.md) | error | opt-in | `log.*` is ignored in client scripts attached to a form (verified); use `console` |
| [`noCommentOnlyEntryPoints`](noCommentOnlyEntryPoints.md) | warn | recommended | No returned entry point whose body holds only comments |
| [`noConflictingClientScriptProps`](noConflictingClientScriptProps.md) | error | recommended | Do not set both `clientScriptFileId` and `clientScriptModulePath` on a form |
| [`noDeprecatedMember`](noDeprecatedMember.md) | error | recommended | No module member or option the type definitions tag `@deprecated` |
| [`noDynamicModulePath`](noDynamicModulePath.md) | error | recommended | `require()` takes module names fixed in the source (a string, or a `const` that holds one), not expressions |
| [`noDynamicSuiteQL`](noDynamicSuiteQL.md) | error | recommended | `runSuiteQL` queries use `?` placeholders, not concatenation or template literals |
| [`noEntryPointPositionalParams`](noEntryPointPositionalParams.md) | error | recommended | No 1.0-style positional parameters on an entry point (`onRequest(request, response)`): it gets one context object |
| [`noErrorInstanceof`](noErrorInstanceof.md) | warn | recommended | No `e instanceof Error` on a caught value: NetSuite errors are not instances of `Error` (verified), so check `e.type === 'error.SuiteScriptError'` |
| [`noErrorStringify`](noErrorStringify.md) | error | recommended | No `JSON.stringify` of an `Error` created with a message (`new Error('x')`): SuiteScript 2.1 drops the non-enumerable `message` |
| [`noExtraDeps`](noExtraDeps.md) | warn | recommended | An `N/` module listed after the last callback parameter (it loads but is unused) |
| [`noExtraParams`](noExtraParams.md) | error | recommended | A callback parameter that the module uses but no dependency fills (it is always `undefined`) |
| [`noFindLineGreaterThanZero`](noFindLineGreaterThanZero.md) | error | recommended | No `findSublistLineWithValue()` result compared with `> 0` (it returns 0 for the first line and -1 when not found) |
| [`noGetRangeAsInputData`](noGetRangeAsInputData.md) | warn | recommended | `getInputData` returns the search object, not `getRange()` results |
| [`noHardcodedAccountUrls`](noHardcodedAccountUrls.md) | warn | recommended | No hard-coded account URL (an account domain, `scriptlet.nl`, `restlet.nl`, `media.nl` or a record page): build it with `N/url` |
| [`noHardcodedAuthPasswords`](noHardcodedAuthPasswords.md) | error | recommended | No string literal passed as a password to `auth.changePassword`/`changeEmail` |
| [`noHardcodedInternalIds`](noHardcodedInternalIds.md) | warn | recommended | No numeric internal id passed to `search.load`, `record.load`, `file.load` and others; use a script parameter or a script id |
| [`noHardcodedSecrets`](noHardcodedSecrets.md) | error | opt-in | No string literal assigned to `password`, `secret`, `apiKey`, ... (the script ID of an API Secret, `custsecret_...`, is fine) |
| [`noHeaderUnderscores`](noHeaderUnderscores.md) | warn | recommended | No underscore in a custom `https.*` header name |
| [`noInsecureCookie`](noInsecureCookie.md) | error | opt-in | A literal `Set-Cookie` value has `HttpOnly`, `Secure` and `SameSite` |
| [`noInsecureRandom`](noInsecureRandom.md) | error | opt-in | No `Math.random()` or timestamp for a token, id or secret; use `N/crypto/random` |
| [`noInvalidDefine`](noInvalidDefine.md) | error | recommended | `define()` has one of the valid AMD shapes (a function or object factory, an optional name and dependency array) |
| [`noInvalidEntryPoints`](noInvalidEntryPoints.md) | error | recommended | Returned entry points belong to the script type, include its required ones and use no 1.0 name (`recalc`, never called: verified) |
| [`noInvalidEnumMember`](noInvalidEnumMember.md) | warn | strict | A member of a module enum (`record.Type.CUSTOMR`) is one the type definitions list |
| [`noInvalidJsonLiteral`](noInvalidJsonLiteral.md) | error | recommended | A literal passed to `JSON.parse` is valid JSON (SuiteScript 2.1 throws on a trailing comma that 2.0 accepted) |
| [`noLocationHeader`](noLocationHeader.md) | error | opt-in | No `Location` header built from a variable; use `N/redirect` |
| [`noLookupInLoop`](noLookupInLoop.md) | warn | recommended | No `record.load`, `query.runSuiteQL`, `search.create`, `search.load` or `search.lookupFields` inside loops or `forEach`/`each`/`map` callbacks |
| [`noMissingModules`](noMissingModules.md) | error | recommended | Load `N/crypto`, `N/log` and `N/util` where they are used: `crypto` fails without its module (error), `log` and `util` are globals (warn) |
| [`noMixedRecordMode`](noMixedRecordMode.md) | error | recommended | No dynamic-mode line call (`selectNewLine`, `commitLine`, ...) on a standard-mode record, nor `setSublistValue` on a dynamic-mode one |
| [`noModernSyntaxInSuiteScript20`](noModernSyntaxInSuiteScript20.md) | error | recommended | No ECMAScript 2015+ syntax (arrow functions, `let`, template literals, shorthand properties, ...) in a file tagged `@NApiVersion` 2.0 or 2.x |
| [`noModuleExtensions`](noModuleExtensions.md) | error | recommended | No `.js` in the module names of `define` and `require`, nor of a built-in module in an `import` (fixable) |
| [`noModuleScopeApiCalls`](noModuleScopeApiCalls.md) | error | recommended | No `N/` API call that costs governance units while `define` runs: it fails there, so call it from an entry point |
| [`noModuleScopeInit`](noModuleScopeInit.md) | warn | recommended | No ungoverned `N/` API call while `define` runs: initialize lazily from an entry point |
| [`noMultipleDefine`](noMultipleDefine.md) | error | recommended | A module calls `define()` only once: NetSuite uses what the first returns and ignores the rest |
| [`noNestedDefineInScript`](noNestedDefineInScript.md) | error | minimal | A server script with `@NScriptType` has no `define([], factory)` statement directly in its `define()` factory |
| [`noOldApiVersion`](noOldApiVersion.md) | warn | recommended | No `@NApiVersion` 1.0, 2.0 or 2.x: NetSuite removes them in 2028.2; upgrade to 2.1 with Oracle's upgrade skill |
| [`noOneBasedSublistLoop`](noOneBasedSublistLoop.md) | error | recommended | No sublist loop from 1 to `<=` the line count that passes the counter as `line` (lines are 0-based) |
| [`noPlainHttpUrl`](noPlainHttpUrl.md) | error | recommended | No `http://` URL passed to `https.*` (Oracle: N/https does not allow HTTP) |
| [`noPositionalCreateColumn`](noPositionalCreateColumn.md) | warn | recommended | `search.createColumn()` takes an options object (`{ name, join }`), not a field id and join (`createColumn('email', 'salesrep')`) |
| [`noPositionalOptions`](noPositionalOptions.md) | error | recommended | No literal passed where a module function takes an options object (`record.load('customer', 1)`) |
| [`noPostMessageWildcard`](noPostMessageWildcard.md) | error | recommended | No `'*'` target origin in `postMessage` |
| [`noPublicFileUpload`](noPublicFileUpload.md) | warn | opt-in | No `isOnline: true` (public file) |
| [`noPublicSavedSearch`](noPublicSavedSearch.md) | warn | opt-in | No saved search made public from a script (`isPublic: true` in `search.create`, or `x.isPublic = true`) |
| [`noQueryColumnFieldAndFormula`](noQueryColumnFieldAndFormula.md) | error | recommended | A query column cannot set both `fieldId` and `formula` |
| [`noRecordLoadForFieldUpdate`](noRecordLoadForFieldUpdate.md) | warn | recommended | A `record.load` followed only by body-field `setValue` and `save` should be `record.submitFields` |
| [`noRecordLoadForLookup`](noRecordLoadForLookup.md) | warn | recommended | A `record.load` whose record is only read with `getValue`/`getText` should be `search.lookupFields` |
| [`noRefusedModuleScopeCalls`](noRefusedModuleScopeCalls.md) | error | minimal | No call that NetSuite refuses while `define` runs (`record.load`, `search.create`, `log.debug`, ...) in a script with `@NScriptType` or a library |
| [`noRequestDrivenAccess`](noRequestDrivenAccess.md) | error | opt-in | No record, search, query or file picked straight from a Suitelet or RESTlet request, and no `file.create` folder or name taken from it |
| [`noRestletStringReturn`](noRestletStringReturn.md) | error | recommended | No string returned from a RESTlet entry point in a file tagged `@NApiVersion` 2.0 or 2.x: 2.0 JSON-encodes it again for JSON callers, 2.1 does not |
| [`noSecretKeyGuidAndSecret`](noSecretKeyGuidAndSecret.md) | error | recommended | `https.createSecretKey` and `crypto.createSecretKey` take `guid` or `secret`, not both |
| [`noSensitiveBrowserStorage`](noSensitiveBrowserStorage.md) | warn | opt-in | No token- or password-named key in `localStorage`/`sessionStorage.setItem` |
| [`noSensitiveLog`](noSensitiveLog.md) | error | recommended | No entry point request headers, whole `https` response or whole response headers in a `log.*` call |
| [`noServerLocaleDateString`](noServerLocaleDateString.md) | warn | recommended | No `toLocaleDateString`, `toLocaleTimeString` or `toLocaleString` on a `Date` in a server script without a `timeZone` option |
| [`noStackInResponse`](noStackInResponse.md) | warn | recommended | No stack trace sent to the client: a caught error's `.stack`, or the error as JSON or a string, in a Suitelet or RESTlet response |
| [`noStringCryptoKey`](noStringCryptoKey.md) | error | recommended | No string `key` (a literal, `encode.convert()` or a `+` with a string) for `crypto.createCipher`, `createDecipher` or `createHmac`; use a `SecretKey` |
| [`noSubrecordCommit`](noSubrecordCommit.md) | error | recommended | No `.commit()` or `.cancel()` on a subrecord of a standard-mode record: it has neither, so the call throws (verified) |
| [`noSuiteQLFetchAfterUnion`](noSuiteQLFetchAfterUnion.md) | error | recommended | No `FETCH FIRST` directly after a `UNION`, `INTERSECT` or `MINUS` in SuiteQL: NetSuite ignores it without an error (verified) |
| [`noSuiteQLLimit`](noSuiteQLLimit.md) | error | recommended | No `LIMIT` in a literal SuiteQL query, inline or in a same-file `const`: it fails to parse (verified); use `FETCH FIRST n ROWS ONLY` or `ROWNUM` |
| [`noSuiteQLOffset`](noSuiteQLOffset.md) | error | recommended | No `OFFSET n ROWS` in SuiteQL: NetSuite ignores it without an error (verified), so no row is skipped |
| [`noSuiteQLSelectStar`](noSuiteQLSelectStar.md) | warn | opt-in | No `SELECT *` in a literal SuiteQL query, inline or in a same-file `const` |
| [`noSuiteQLSystemNoteJoin`](noSuiteQLSystemNoteJoin.md) | warn | opt-in | No `JOIN SystemNote` in a literal SuiteQL query, inline or in a same-file `const` |
| [`noSuiteQLTypeInSearch`](noSuiteQLTypeInSearch.md) | error | recommended | No SuiteQL abbreviation (`PurchOrd`) as the `type` of `search.create` |
| [`noSuiteScript1Api`](noSuiteScript1Api.md) | error | recommended | No SuiteScript 1.0 methods (`getFieldValue`, `e.getCode()`) or `window.nlapi*` |
| [`noSuiteScript20SyntaxError`](noSuiteScript20SyntaxError.md) | error | minimal | A 2.0 or 2.x script with `@NScriptType` has no syntax NetSuite can't parse under 2.0 (arrow functions, `let`, classes, spread, `??`, ...) |
| [`noSuiteScript21OnlyDependency`](noSuiteScript21OnlyDependency.md) | error | minimal | A 2.0 or 2.x server script with `@NScriptType` has no 2.1-only module (`N/llm`, `N/pgp`, `N/crypto/random`, ...) as a `define` dependency |
| [`noSuiteScript21OnlyModule`](noSuiteScript21OnlyModule.md) | error | recommended | No 2.1-only module (`N/llm`, `N/pgp`, `N/dataStore`, ...) in a file tagged `@NApiVersion` 2.0 or 2.x (verified for all six) |
| [`noToSource`](noToSource.md) | error | recommended | No `toSource()`: it throws in SuiteScript 2.1 (verified in a server script, unverified in a client script) |
| [`noUnavailableServerGlobals`](noUnavailableServerGlobals.md) | error | recommended | No browser or Node global that server scripts don't have (`console`, `window`, `fetch`, `Buffer`, `setTimeout`, ...) |
| [`noUnknownModuleDependency`](noUnknownModuleDependency.md) | error | minimal | No `N/` module that NetSuite doesn't have as a dependency of a file's first `define`, `N/types` and `N/plugins/*` included |
| [`noUnknownModuleMember`](noUnknownModuleMember.md) | error | recommended | Only members the type definitions export are read or imported from an `N/` module (`record.loadRecord` is not one) |
| [`noUnknownModules`](noUnknownModules.md) | error | recommended | No `N/` module that NetSuite doesn't have in an `import`, a `require` or a later `define`, `N/types` and `N/plugins/*` included |
| [`noUnknownOptions`](noUnknownOptions.md) | warn | strict | No option the type definitions do not list for a module function (`record.load({ typ: 'x' })`) |
| [`noUnsafeCsp`](noUnsafeCsp.md) | warn | opt-in | No Content-Security-Policy that lets any script run (`'unsafe-inline'`, `'unsafe-eval'`, `*` or a bare scheme for scripts) |
| [`noUnsanitizedHtml`](noUnsanitizedHtml.md) | error | recommended | No non-static value assigned to `innerHTML`/`outerHTML` or passed to `insertAdjacentHTML`/`document.write` (client scripts) |
| [`noUnsupportedModuleInCustomTool`](noUnsupportedModuleInCustomTool.md) | error | minimal | No `N/llm` or `N/sftp` in the `define()` of a script with `@NScriptType CustomTool` (it deploys, but calling the tool fails, verified) |
| [`noUnsupportedScriptType`](noUnsupportedScriptType.md) | error | minimal | In a 2.1 file, `@NScriptType` has a value NetSuite accepts: not empty, not unknown and not a plug-in type it refuses for 2.1 |
| [`noUnsupportedServerPromise`](noUnsupportedServerPromise.md) | error | recommended | No `<module>.<function>.promise()` in a server script where the server has no such member (`file.load.promise`): it throws a TypeError |
| [`noUnsupportedServerWidgetFieldType`](noUnsupportedServerWidgetFieldType.md) | error | recommended | No `DATETIME` in `addField` and no unsupported type in `List.addColumn` |
| [`noUntaggedSuiteScript1`](noUntaggedSuiteScript1.md) | warn | recommended | No untagged SuiteScript 1.0 file: upgrade it to 2.1 with Oracle's upgrade skill |
| [`noWeakHash`](noWeakHash.md) | error | recommended | No MD5 or SHA-1 in `crypto.createHash` or `createHmac`, and no SHA-1 in `certificate.createSigner`: each throws |
| [`noWeakOriginCheck`](noWeakOriginCheck.md) | error | recommended | No `message` listener that reads the event without a strict check of its `origin` |
| [`noWildcardCors`](noWildcardCors.md) | error | recommended | No `Access-Control-Allow-Origin: *` response header |
| [`noWrongScriptTypeModules`](noWrongScriptTypeModules.md) | error | recommended | No module the script type does not support, such as `N/currentRecord` in a server script or a server-only module in a client script |
| [`preferLibraryApiVersion`](preferLibraryApiVersion.md) | warn | strict | A library (a module that is not a script) has an `@NApiVersion` tag, which Oracle makes optional there |
| [`preferLogDetails`](preferLogDetails.md) | warn | strict | `log.debug`, `audit`, `error` and `emergency` get `details`, not only a title (Oracle marks `details` optional) |
| [`preferMatchingModuleNames`](preferMatchingModuleNames.md) | warn | strict | Conventional identifier per `N/` module (`N/record` -> `record`, or `_record` when unused) |
| [`requireApiVersion`](requireApiVersion.md) | error | recommended | A client script, or a script known only by its entry points or a bad `@NScriptType`, declares `@NApiVersion`, once per JSDoc block |
| [`requireArrayOption`](requireArrayOption.md) | error | recommended | `email.send` `cc`/`bcc` and `recordView.viewItems` `fields` are arrays, not a single value (it throws) |
| [`requireClientValidateReturn`](requireClientValidateReturn.md) | error | recommended | `saveRecord` and `validate*` return a value on every path, or NetSuite blocks the save or the change, and none of them is `async` |
| [`requireCustpagePrefix`](requireCustpagePrefix.md) | error | recommended | The `id` of a UI object added to an existing page (`context.form.addField`, ...) starts with `custpage` |
| [`requireDefine`](requireDefine.md) | error | recommended | A file uses `define()`, not a top-level `require([...], cb)`: a library with one loads as `undefined` (verified) |
| [`requireDefineInScript`](requireDefineInScript.md) | error | minimal | A script with `@NScriptType` (server or client) uses `define()`, not a top-level `require([...], cb)` (NetSuite refuses its script record, verified) |
| [`requireEachReturn`](requireEachReturn.md) | error | recommended | A `.run().each` or `.iterator().each` callback, or its `.each.promise` form, returns a value (`true` to continue) |
| [`requireEntryPoint`](requireEntryPoint.md) | error | minimal | A client or server script with `@NScriptType` returns at least one entry point of that type from its first `define` |
| [`requireLogTitle`](requireLogTitle.md) | warn | recommended | `log.debug`, `audit`, `error` and `emergency` need a title that is not empty, `null` or `undefined` |
| [`requireOptions`](requireOptions.md) | error | recommended | Every required option of a module function (`record.load`, `search.create`, `email.send`, ...) is present |
| [`requireOrderByForPagedSuiteQL`](requireOrderByForPagedSuiteQL.md) | error | recommended | A literal `runSuiteQLPaged` query has an `ORDER BY` (Oracle: duplicate or missing results without one; not reproduced in 10 passes) |
| [`requireQueryOptions`](requireQueryOptions.md) | error | recommended | Required `createColumn`/`createCondition`/`createSort` options (`fieldId` or `formula`, `type` with `formula`, ...) are present |
| [`requireScriptType`](requireScriptType.md) | error | recommended | `@NScriptType` has a valid value, appears once in its block, and is declared by a script whose entry points imply a type |
| [`requireServerResponseOptions`](requireServerResponseOptions.md) | error | recommended | Required `response.setHeader`/`write`/`writeFile`/... options are present |
| [`requireServerWidgetOptions`](requireServerWidgetOptions.md) | error | recommended | Required `addField`/`addButton`/`addSublist`/`addColumn`/... options (`id`, `label`, `type`, ...) are present |
| [`requireUserEventTypeEnum`](requireUserEventTypeEnum.md) | warn | recommended | Compare a user event's `context.type` with `context.UserEventType` members, not string literals |
| [`requireValidApiVersion`](requireValidApiVersion.md) | error | minimal | A server script with `@NScriptType` declares `@NApiVersion`, and no file gives the tag an empty or invalid value (NetSuite refuses each, verified) |

## Native Biome rules

Biome's own rules that our configs turn on because an Oracle source asks for them or because they replace a rule of ours. `configs/recommended` and `configs/strict` also turn on every other rule Biome recommends. The severity `on` means Biome's own default for the rule. See [how the rules work](../how-rules-work.md#native-biome-rules).

| Rule | Severity | Preset | Description |
| --- | --- | --- | --- |
| [`noAlert`](https://biomejs.dev/linter/rules/no-alert/) | warn | recommended | No `alert`, `confirm` or `prompt`; use `N/ui/dialog` or `N/ui/message` (SAFE guide: `dialog.alert()`, "NOT alert()") |
| [`noEmptyBlockStatements`](https://biomejs.dev/linter/rules/no-empty-block-statements/) | warn | recommended | No empty block, such as a `catch` that hides an error; a comment inside says it is on purpose (OWASP skill's checklist: "no empty catch blocks") |
| [`noGlobalEval`](https://biomejs.dev/linter/rules/no-global-eval/) | error | recommended | No `eval()` (Oracle's OWASP skill: "Never use `eval`") |
| [`noSecrets`](https://biomejs.dev/linter/rules/no-secrets/) | on | recommended | No hard-coded credential: a format Biome knows (AWS key, Slack token, JWT, password in a URL) or a string that looks random |
| [`noShadow`](https://biomejs.dev/linter/rules/no-shadow/) | warn | recommended | No variable with the name of one in an outer scope, such as a `record` that hides the loaded module |
| [`noUndeclaredVariables`](https://biomejs.dev/linter/rules/no-undeclared-variables/) | error | recommended | No undeclared variable: reading one throws `ReferenceError`, and so does assigning to one under `'use strict'` in 2.1 |
| [`noUnusedFunctionParameters`](https://biomejs.dev/linter/rules/no-unused-function-parameters/) | warn | recommended | No unused parameter, such as a dependency the module never uses; start its name with `_` to keep one on purpose |
| [`noVar`](https://biomejs.dev/linter/rules/no-var/) | warn | strict | Use `const`/`let`, not `var` (upgrade skill: "Modernize JavaScript") |
| [`useConst`](https://biomejs.dev/linter/rules/use-const/) | warn | strict | Use `const` for never-reassigned bindings (upgrade skill) |
| [`useForOf`](https://biomejs.dev/linter/rules/use-for-of/) | warn | strict | Use `for...of` where the index is only used to read (upgrade skill) |
| [`useTemplate`](https://biomejs.dev/linter/rules/use-template/) | warn | strict | Use template literals, not string concatenation (upgrade skill) |
