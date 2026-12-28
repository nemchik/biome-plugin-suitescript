# Contradictions

Places where Oracle's agent skills, the type definitions and Oracle's documentation disagree with each other, or one disagrees with itself. A rule that depends on one cites its id (`C-001`) in its source comment. See [`README.md`](README.md) for how to verify one, and [Verified facts](../rule-priority.md#verified-facts) for what a verification can overrule.

Status is one of:

- **unverified**: nobody has run a test. The rule follows the higher-ranked source and says so.
- **verified**: a test ran. The results page explains it and records the decision.
- **not testable**: a disagreement about a recommendation, not about platform behavior, so no test can settle it. The decision is recorded here.

What a contradiction may block, and how a recommendation conflict or a code sample is handled, is stated once in [Contradictions](../rule-priority.md#contradictions).

An unverified contradiction cites the issue that will verify it.

Each contradiction is one section: a `### C-NNN` heading, then one line each for status, the contradiction, the sources, the results page or issue, and the decision. Keep every field on a single line and add a new one at the end with the next id, so a change touches only its own section. Find a status with `grep -A2 '^### C-001' contradictions.md`, or list them all with `grep -E '^(### C-|- \*\*Status)' contradictions.md`.

## Contradictions

### C-001

- **Status:** verified
- **Contradiction:** Is `N/log` global? The learning skill says it is "not globally available"; Oracle's documentation and the upgrade skill say it is loaded by default.
- **Sources:** [learning skill](../../.agents/skills/netsuite-suitescript-learning/SKILL.md#L867) vs [upgrade skill](../../.agents/skills/netsuite-suitescript-upgrade/SKILL.md#L347) and [its breaking-changes reference](../../.agents/skills/netsuite-suitescript-upgrade/references/breaking-changes.md#L792); [N/log help](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4574548135.html)
- **Results or issue:** [globals-log-util](results/globals-log-util.md), [globals-shadowing](results/globals-shadowing.md), [globals-log-util-suitelet](results/globals-log-util-suitelet.md), [globals-shadowing-suitelet](results/globals-shadowing-suitelet.md), [globals-log-util-mapreduce](results/globals-log-util-mapreduce.md), [globals-log-util-scheduled](results/globals-log-util-scheduled.md), [globals-log-util-userevent](results/globals-log-util-userevent.md), [client-globals-and-record-id](results/client-globals-and-record-id.md), [globals-shadowing-client](results/globals-shadowing-client.md), [globals-log-util-entry-points](results/globals-log-util-entry-points.md), #68
- **Decision:** `log` and `util` are globals equal to the `N/log` and `N/util` modules, and the learning skill is wrong. Rebinding either name inside a module hides the global in that scope and nothing fails. Tested at 2026.2: a RESTlet, a Suitelet, a Scheduled script, a Map/Reduce script (`getInputData`, `map`, `reduce`, `summarize`), a User Event script (`beforeLoad`, `beforeSubmit` and `afterSubmit`, on create and edit), a Workflow Action script and a client script (browser console and a deployed 2.1 client script); every run gave the same result. Not tested: Mass Update, Portlet, plug-in, Bundle Installation and SDF Installation scripts, the other client entry points and User Event event types. Oracle says the globals are loaded in every script: the [log Object](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4387812838.html) and [util Object](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4387813290.html) help pages say each is loaded "by default for all script types", and the [upgrade skill](../../.agents/skills/netsuite-suitescript-upgrade/SKILL.md#L347) and [its breaking-changes reference](../../.agents/skills/netsuite-suitescript-upgrade/references/breaking-changes.md#L792) call `log` global. The maintainer decided on 2026-12-20 that the completed tests are enough to treat this as fully verified for every script type and entry point, in spite of the gaps; future rules treat it as fully verified until a test proves otherwise, and #68 is closed. Follows the documentation on the fact. Whether to load the modules anyway is a separate choice: since 2.0 the one answer is to load them ([ADR 0019](../adr/0019-preference-rules-say-why-they-exist.md), which supersedes ADR 0006).

### C-002

- **Status:** not testable
- **Contradiction:** Are script parameters a place for secrets? The OWASP skill's `SKILL.md` shows them as the safe place; its `references/02` says they are not a secret store and points to API Secrets.
- **Sources:** [OWASP skill `SKILL.md`](../../.agents/skills/netsuite-owasp-secure-coding/SKILL.md#L659) vs [its `references/02`](../../.agents/skills/netsuite-owasp-secure-coding/references/02-authentication-session.md#L53)
- **Results or issue:** none
- **Decision:** `SKILL.md` outranks the reference, but the `noHardcodedSecrets` message follows the reference as the more precise advice.

### C-003

- **Status:** verified
- **Contradiction:** Are `addButton`'s `id` and `addSecretKeyField`'s `restrictToScriptIds` required? The method pages say yes; the type definitions make them optional.
- **Sources:** [`Form.addButton`](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4337761696.html), [`Form.addSecretKeyField`](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4550325064.html) vs [type definitions](https://github.com/headintheclouddev/typings-suitescript-2.1/blob/877ba62188802b1c2bdaae0b95ee33d069d14105/N/ui/serverWidget.d.ts#L7) ([`restrictToScriptIds?`](https://github.com/headintheclouddev/typings-suitescript-2.1/blob/877ba62188802b1c2bdaae0b95ee33d069d14105/N/ui/serverWidget.d.ts#L100))
- **Results or issue:** [serverwidget-options](results/serverwidget-options.md), #70, #192
- **Decision:** The pages are right: both calls throw `SSS_MISSING_REQD_ARGUMENT` without the option, on a `createForm` form; `addButton` without `id` throws the same on a user event `beforeLoad` form in create, view and edit (hand check, #192). `requireServerWidgetOptions` requires both and stays `error`.

### C-004

- **Status:** verified
- **Contradiction:** Does `serverWidget.FieldType.DATETIME` exist? Oracle says it is not supported with `addField` ("you must specify DATETIMETZ"); the type definitions have no such member.
- **Sources:** [`serverWidget.FieldType`](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4332671056.html) vs [type definitions (`DATETIMETZ` only)](https://github.com/headintheclouddev/typings-suitescript-2.1/blob/877ba62188802b1c2bdaae0b95ee33d069d14105/N/ui/serverWidget.d.ts#L594)
- **Results or issue:** [serverwidget-options](results/serverwidget-options.md), #70, #192
- **Decision:** `FieldType.DATETIME` exists at runtime (value `"DATETIME"`), so the type definitions are wrong; `addField` rejects it and `'datetime'`, and accepts `DATETIMETZ`, as Oracle says. `noUnsupportedServerWidgetFieldType` stays `error`; an enum-member gap keeps `noInvalidEnumMember` quiet about `DATETIME`.

### C-005

- **Status:** verified
- **Contradiction:** What is the default `Content-Type` of `https.post`? The `N/https` default table contradicts the `https.post` page.
- **Sources:** [`N/https` default table](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4418229131.html) vs [`https.post` page](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4567628658.html)
- **Results or issue:** [https-default-content-type](results/https-default-content-type.md), #71
- **Decision:** The `https.post` page is right: string `text/xml`, object `application/x-www-form-urlencoded`, `Uint8Array` `application/octet-stream`. The `N/https` default table has the Object and Uint8Array rows swapped. No rule relies on it.

### C-006

- **Status:** verified
- **Contradiction:** Which options does `https.createSecretKey` take? Its sample uses an option the method page does not list.
- **Sources:** [`https.createSecretKey`](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4418247967.html) (sample vs method page)
- **Results or issue:** [crypto-api-secret](results/crypto-api-secret.md), #71
- **Decision:** Oracle's method page is right: `guid` and `secret` together throw `MUTUALLY_EXCLUSIVE_ARGUMENTS`, in `https.createSecretKey` and in `crypto.createSecretKey`; each works alone. `passwordGuid` does not replace `guid`. The page's sample now passes only listed options (`guid`, `encoding`). `noSecretKeyGuidAndSecret` stays `error` in `recommended`.

### C-007

- **Status:** verified
- **Contradiction:** Must `sendRedirect` parameters be prefixed `custparam`? The page says so; its own sample does not.
- **Sources:** [`ServerResponse.sendRedirect`](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4315616450.html) (page vs sample)
- **Results or issue:** [redirect-parameter-prefix](results/redirect-parameter-prefix.md), #71
- **Decision:** An unprefixed parameter reaches the target Suitelet under its own name, through `redirect.toSuitelet` and `ServerResponse.sendRedirect` (hand check, 2026.2): the sample is right, the "must be prefixed" sentence is wrong. Not relied on by a rule.

### C-008

- **Status:** verified
- **Contradiction:** Do `crypto.HashAlg.MD5` and `SHA1` exist? The OWASP skill uses them; the type definitions list only `SHA256` and `SHA512`.
- **Sources:** [OWASP skill](../../.agents/skills/netsuite-owasp-secure-coding/references/06-cryptography-data-protection.md#L63) vs [type definitions](https://github.com/headintheclouddev/typings-suitescript-2.1/blob/877ba62188802b1c2bdaae0b95ee33d069d14105/N/crypto.d.ts#L141), [`crypto.HashAlg` help](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4358655346.html)
- **Results or issue:** [crypto-hashalg](results/crypto-hashalg.md), #41
- **Decision:** `MD5` and `SHA1` exist in `crypto.HashAlg` (Oracle's page and the type definitions omit them), but `createHash` rejects them (`HASHING_ALGORITHM_IS_NO_LONGER_VALID`). `noWeakHash` stays opt-in; a clearer message is a follow-up. Later: both were done; `noWeakHash` is an `error` in `recommended` with a message naming the runtime error ([ADR 0005](../adr/0005-guessing-rules-are-in-no-preset.md), Consequences).

### C-009

- **Status:** verified
- **Contradiction:** `util.isAsyncFunction`: Oracle documents it; the type definitions do not declare it.
- **Sources:** [`util.isAsyncFunction`](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_159485198809.html) vs [type definitions (no member)](https://github.com/headintheclouddev/typings-suitescript-2.1/blob/877ba62188802b1c2bdaae0b95ee33d069d14105/N/util.d.ts#L1)
- **Results or issue:** [util-type-checks](results/util-type-checks.md)
- **Decision:** It works at runtime. `noUnknownModuleMember` no longer reports it: a member gap in `scripts/typings-gaps.ts` supplies it (#75). The missing declaration is still to be reported upstream with the type definitions project.

### C-010

- **Status:** verified
- **Contradiction:** `util.nanoTime`: the type definitions declare it, Oracle has no page for it. On the client it is missing; on the server it exists but throws (debugger and deployed RESTlet).
- **Sources:** [type definitions](https://github.com/headintheclouddev/typings-suitescript-2.1/blob/877ba62188802b1c2bdaae0b95ee33d069d14105/N/util.d.ts#L14) vs runtime; no help page (the [`N/util` page](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4569538303.html) lists no `nanoTime`)
- **Results or issue:** [util-nanotime](results/util-nanotime.md), #67
- **Decision:** No rule concerns it. Unusable in server scripts; reporting it upstream is now justified.

### C-011

- **Status:** verified
- **Contradiction:** Does an N/ call at module scope fail deployment? The SAFE guide says so, but its examples (`getCurrentScript`, `record.load`) are calls that appear to work.
- **Sources:** [SAFE guide, pitfall 129](../../.agents/skills/netsuite-sdf-safe-guide/SKILL.md#L1973) vs its own examples
- **Results or issue:** [module-scope-runtime-calls](results/module-scope-runtime-calls.md), [module-scope-search-call](results/module-scope-search-call.md), [module-scope-record-calls](results/module-scope-record-calls.md), [unrunnable-entry-scripts](results/unrunnable-entry-scripts.md), [module-scope-calls-lazy-library](results/module-scope-calls-lazy-library.md), [module-scope-parameter-and-cache](results/module-scope-parameter-and-cache.md), [module-scope-parameter-and-cache-2-0](results/module-scope-parameter-and-cache-2-0.md), [module-scope-calls-2-0](results/module-scope-calls-2-0.md), [named-factory-module-scope](results/named-factory-module-scope.md), #69, #257, #415, #435
- **Decision:** `record.create` and `record.load` at module scope stop the module loading (the claim holds for them); a search throws a catchable `SSS_USAGE_LIMIT_EXCEEDED`; `runtime.getCurrentScript()`, `runtime.envType` and `search.createColumn()` work, in a RESTlet's dependency. When NetSuite creates a Suitelet's script record it runs the `define` callback with every API module unavailable, so an uncaught governed call (all seven tried: `record.create`, `query.runSuiteQL`, `https.get`, `search.lookupFields`, `file.load`, `config.load` and `currency.exchangeRate`), `search.create`, `runtime.getCurrentUser()`, `runtime.envType`, `format.format` or any `log` method there, or `record.create` in a library listed as a dependency, refuses the record; `runtime.getCurrentScript()` and `search.createColumn()` do not (#257). `runtime.getCurrentScript().getParameter()` and `cache.getCache()` refuse a 2.1 Suitelet's too, but both work at module scope when the file is uploaded over that of its existing script record. A new 2.0 or 2.x Suitelet is refused for `cache.getCache()` and `search.create()`, not for `getParameter()`, `runtime.getCurrentUser()`, `runtime.envType` or `format.format()`; a new client script is refused for `runtime.getCurrentUser()` in 2.1 and not in 2.0 or 2.x. A 2.1 Suitelet is refused for `search.create()` in a `define` callback given by name as in an inline one. A governed call inside `try` lets the record be created and throws `SSS_USAGE_LIMIT_EXCEEDED` on every run. In a library loaded with `require` inside an entry point, all three governed calls work. A client script was refused the same way, and so was a 2.1 script that lists a library with such a call, directly or through another library. `noRefusedModuleScopeCalls` (`error`, `minimal`) reports these uses in a script with `@NScriptType`, client scripts included, and in a library; `noModuleScopeApiCalls` (`error`) reports the other governed calls (#214); `noModuleScopeInit` (`warn`) reports the rest. Since #415 `cache.getCache()`, and `getParameter()` in a 2.1 script or a library, are among the uses `noRefusedModuleScopeCalls` reports.

### C-012

- **Status:** verified
- **Contradiction:** Does a SuiteQL abbreviation as the `type` of `search.create` throw? Only the SAFE guide says so.
- **Sources:** [SAFE guide, pitfall 138](../../.agents/skills/netsuite-sdf-safe-guide/SKILL.md#L1991) (no other source)
- **Results or issue:** [suiteql-type-in-search](results/suiteql-type-in-search.md), #69
- **Decision:** Abbreviations throw `INVALID_RCRD_TYPE: The record type [...] is invalid.`; `Estimate` and `CashSale` are valid types. `noSuiteQLTypeInSearch` keeps `error`.

### C-013

- **Status:** verified
- **Contradiction:** `util.isObject`: Oracle says "plain object"; the type definitions type it as `obj is object`, which is broader.
- **Sources:** [`util.isObject`](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4434780923.html) vs [type definitions](https://github.com/headintheclouddev/typings-suitescript-2.1/blob/877ba62188802b1c2bdaae0b95ee33d069d14105/N/util.d.ts#L5)
- **Results or issue:** [util-isobject](results/util-isobject.md)
- **Decision:** It is true only for plain objects. No native pattern is equivalent, so no rule prefers it.

### C-014

- **Status:** verified
- **Contradiction:** `util.isString`, `isNumber`, `isBoolean`: the module page's table says "a value that evaluates to" one, the member pages say "object or primitive", the type definitions declare plain guards.
- **Sources:** [`N/util` table](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4569538303.html), [`isString`](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4434798099.html), [`isNumber`](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4434771374.html), [`isBoolean`](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4434638340.html) vs [type definitions](https://github.com/headintheclouddev/typings-suitescript-2.1/blob/877ba62188802b1c2bdaae0b95ee33d069d14105/N/util.d.ts#L2) ([`isString`](https://github.com/headintheclouddev/typings-suitescript-2.1/blob/877ba62188802b1c2bdaae0b95ee33d069d14105/N/util.d.ts#L7))
- **Results or issue:** [util-type-checks](results/util-type-checks.md)
- **Decision:** They accept boxed values as well as primitives, so `typeof` forms are lookalikes (documented on the rule).

### C-015

- **Status:** verified
- **Contradiction:** Is `instanceof` unsupported on SuiteScript objects, with the global `toString()` as its replacement? Oracle says so; nothing else covers it.
- **Sources:** [global `toString()` help](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4542785226.html), [`N/util` page](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4569538303.html)
- **Results or issue:** [global-tostring](results/global-tostring.md), #73
- **Decision:** `obj.toString()` returns the type name; the global function form does not; `instanceof Object` and `instanceof Array` do not throw on SuiteScript objects, and `search.Search` is not a constructor. No rule relies on it.

### C-016

- **Status:** verified
- **Contradiction:** Can a server script call a Suitelet with `https.requestSuitelet`, and with which options? Oracle: internal calls for authenticated users, `urlParams`, `options.external` removed in 2024.1. The type definitions: only `external: true` is supported, for anonymous client scripts. The SAFE guide: server-to-server, with a `params` option.
- **Sources:** [Oracle `https.requestSuitelet`](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_44162330742.html) vs [type definitions](https://github.com/headintheclouddev/typings-suitescript-2.1/blob/877ba62188802b1c2bdaae0b95ee33d069d14105/N/https.d.ts#L101) vs [SAFE guide, pitfall 104](../../.agents/skills/netsuite-sdf-safe-guide/SKILL.md#L1831)
- **Results or issue:** [https-request-suitelet](results/https-request-suitelet.md), [https-blocked-headers](results/https-blocked-headers.md), #130
- **Decision:** Yes, verified from a Suitelet and a RESTlet. A Suitelet that called itself with `scriptId`, `deploymentId`, `urlParams` and `headers` got code 200 and its own response ([https-blocked-headers](results/https-blocked-headers.md)). From a RESTlet, the only script type they were tested in, `params` and `external` each throw ([https-request-suitelet](results/https-request-suitelet.md)). The runner, a RESTlet, reaches its Suitelet host with `requestSuitelet` (same page, Decision), so a probe can be a Suitelet ([ADR 0010](../adr/0010-suitescript-verify-2-writes-the-runner-role-and-hosts-suitelet-probes.md)). Still open: a call that names a RESTlet's script id returned an object that was not inspected. The type definitions have since marked `external` deprecated ("removed in NetSuite 2024.1", [commit `bdef5d5`](https://github.com/headintheclouddev/typings-suitescript-2.1/blob/bdef5d5ff1422f4e4808f1081d5ea9db735ba2f2/N/https.d.ts#L112)), though the method's own comment still says only `external: true` is supported.

### C-017

- **Status:** verified
- **Contradiction:** Can a RESTlet read `scriptnote`, the execution log? The SAFE guide says SuiteQL reads it (all server script types, columns `date`, `type`, `title`, `detail`, `scriptType`). Oracle documents the Execution Log subtab, the Script Execution Logs page and a "Server Script Log search", and says log persistence is not guaranteed; the type definitions list `query.Type.SCRIPT_NOTE`.
- **Sources:** [SAFE guide, performance queries appendix](../../.agents/skills/netsuite-sdf-safe-guide/references/appendices/appendix-perf-queries.md#L31) vs [Oracle N/log](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4574548135.html) vs [type definitions](https://github.com/headintheclouddev/typings-suitescript-2.1/blob/877ba62188802b1c2bdaae0b95ee33d069d14105/N/query.d.ts#L1173)
- **Results or issue:** [script-note-read](results/script-note-read.md), #130
- **Decision:** Verified for SuiteQL and `search.create` only; the `query.create` result is ambiguous. The SuiteQL read needs a permission: SuiteScript (`ADMI_CUSTOMSCRIPT`) at View is enough, and a role without it gets `Record 'scriptnote' was not found.` Whether another permission would do is not tested. Evidence only. The probe reads counts, types and column kinds, never a title or detail, so no log text reaches the page.

### C-018

- **Status:** verified
- **Contradiction:** Can a Suitelet response set `Strict-Transport-Security`? The OWASP skill sets it as a security header; Oracle lists it in the Suitelet response blocklist, where setting it throws `SSS_INVALID_HEADER`.
- **Sources:** [OWASP skill `SKILL.md`](../../.agents/skills/netsuite-owasp-secure-coding/SKILL.md#L2776), [its `references/05`](../../.agents/skills/netsuite-owasp-secure-coding/references/05-security-misconfiguration.md#L326) vs [Oracle N/https, Suitelet Response HTTPS Header Blocklist](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4418229131.html)
- **Results or issue:** [suitelet-hsts-header](results/suitelet-hsts-header.md), [suitelet-blocked-header-control](results/suitelet-blocked-header-control.md), #231
- **Decision:** Oracle is right: setting it throws `SSS_INVALID_HEADER`, and NetSuite sends its own HSTS header. `noBlockedResponseHeader` keeps `Strict-Transport-Security`.

### C-019

- **Status:** verified
- **Contradiction:** Skill examples call `N/` APIs at module scope, while SAFE pitfall 129 says any such call fails deployment: the SAFE guide's performance-timing appendix reads `runtime.getCurrentScript().getParameter()` and the OWASP skill calls `cache.getCache()` while `define()` runs. The examples are code samples, so they are evidence about behavior, not advice.
- **Sources:** [SAFE guide, pitfall 129](../../.agents/skills/netsuite-sdf-safe-guide/SKILL.md#L1973) vs [SAFE guide, performance-timing appendix](../../.agents/skills/netsuite-sdf-safe-guide/references/appendices/appendix-perf-timing.md#L77), [OWASP skill `SKILL.md`](../../.agents/skills/netsuite-owasp-secure-coding/SKILL.md#L1864)
- **Results or issue:** [module-scope-runtime-calls](results/module-scope-runtime-calls.md), [module-scope-record-calls](results/module-scope-record-calls.md), [module-scope-parameter-and-cache](results/module-scope-parameter-and-cache.md), [module-scope-parameter-and-cache-2-0](results/module-scope-parameter-and-cache-2-0.md), C-011
- **Decision:** Settled by C-011: `runtime.getCurrentScript()` works at module scope, `record.create` and `record.load` stop the module loading, so pitfall 129 is wrong as a blanket claim. `getParameter()` and `cache.getCache()` refuse a new 2.1 Suitelet's script record (`getParameter()` not a 2.0 or 2.x one's), so pitfall 129 holds for these two calls when a deploy creates the record; in the file of a record that exists, both work. `noModuleScopeApiCalls` follows C-011 (#214).

### C-020

- **Status:** not testable
- **Contradiction:** Is a `'*'` target origin for `postMessage` acceptable? SAFE pitfall 31's sample posts to `window.opener` with `'*'`; the OWASP skill says never use `'*'` (OSCP-038), and the learning skill's version of the same popup pattern uses a specific origin.
- **Sources:** [SAFE guide, pitfall 31](../../.agents/skills/netsuite-sdf-safe-guide/SKILL.md#L1720) vs [OWASP skill, OSCP-038](../../.agents/skills/netsuite-owasp-secure-coding/SKILL.md#L2097), [learning skill](../../.agents/skills/netsuite-suitescript-learning/SKILL.md#L947)
- **Results or issue:** none
- **Decision:** SAFE's `'*'` is a code sample, not advice, so this is not a recommendation conflict: the OWASP skill's advice stands. `noPostMessageWildcard` is `error` in `recommended`, at the OWASP skill's level (OSCP-038, High) under ADR 0013.

### C-021

- **Status:** verified
- **Contradiction:** Does `mainline` filter `TransactionLine` reliably in SuiteQL? SAFE pitfall 53 says `MainLine = 'T'` and `'F'` work; the SAFE quick reference says `mainline = 'F'` is unreliable and to filter on `item IS NOT NULL` instead.
- **Sources:** [SAFE guide, pitfall 53](../../.agents/skills/netsuite-sdf-safe-guide/SKILL.md#L1742) vs [SAFE quick reference](../../.agents/skills/netsuite-sdf-safe-guide/quick-reference.md#L614)
- **Results or issue:** [suiteql-transaction-lines](results/suiteql-transaction-lines.md)
- **Decision:** It depends on the transaction type, so both sources are partly wrong. On invoices and sales orders `mainline = 'T'` is the one header line and `'F'` gives exactly the item lines (the same rows as `item IS NOT NULL`); on journals every line is `'T'`, so `'F'` and `item IS NOT NULL` both drop every journal line. No rule depends on it, and none is added: the right filter depends on a type a rule cannot see.

### C-022

- **Status:** verified
- **Contradiction:** Is `SpaClientScript` an `@NScriptType` value? The SAFE guide's script-type table lists it as one; its SPA section and pitfall 56 say the SPA client file carries no `@NScriptType`.
- **Sources:** [SAFE guide, script types](../../.agents/skills/netsuite-sdf-safe-guide/SKILL.md#L140) vs [its SPA notes](../../.agents/skills/netsuite-sdf-safe-guide/SKILL.md#L1291), [pitfall 56](../../.agents/skills/netsuite-sdf-safe-guide/SKILL.md#L1745), [Oracle SPA client script](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/article_161796598422.html), [Oracle SPA server script](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/article_161796599785.html)
- **Results or issue:** [spa-client-script-type](results/spa-client-script-type.md), #210, #236
- **Decision:** File Cabinet upload rejects a file tagged `SpaClientScript` ("Unsupported script type"; NetSuite's list of valid values has `spaserverscript` but no `spaclientscript`), so the SAFE guide's script-type table is wrong and its SPA section, pitfall 56 and Oracle's SPA client script page are right: the SPA client file carries no `@NScriptType`. SDF deployed a `<singlepageapp>` whose client file had the tag (SDF does not judge the type tag of uploaded files at all) and the SPA ran it, so the tag is tolerated there but makes the file un-uploadable through the UI. `requireScriptType` already reports `SpaClientScript` as invalid and leaves an untagged SPA client file alone (#210); no rule change.

### C-023

- **Status:** verified
- **Contradiction:** Does `BUILTIN.DF()` work with `SELECT DISTINCT` or `GROUP BY`? The SAFE guide's performance reference says such a query throws "Invalid or unsupported search"; its own `N/cache` sample runs `SELECT DISTINCT` with `BUILTIN.DF()` columns and groups by `BUILTIN.DF()`.
- **Sources:** [SAFE guide, performance reference](../../.agents/skills/netsuite-sdf-safe-guide/references/03-performance-optimization.md#L649) vs [its `N/cache` sample](../../.agents/skills/netsuite-sdf-safe-guide/references/appendices/appendix-ncache-sample.md#L320)
- **Results or issue:** [suiteql-transaction-lines](results/suiteql-transaction-lines.md)
- **Decision:** It works: every `DISTINCT` and `GROUP BY` form with `BUILTIN.DF()` ran and returned as many rows as its plain control. The performance reference's "Invalid or unsupported search" does not happen, and the `N/cache` sample is right. No rule reports it.

### C-024

- **Status:** not testable
- **Contradiction:** Should a script log `e.stack`? The OWASP skill's logging reference says never log it in production; the OWASP skill's `SKILL.md` logs it in a sample marked GOOD, and the SAFE guide's security reference logs it too.
- **Sources:** [OWASP skill, `references/10`](../../.agents/skills/netsuite-owasp-secure-coding/references/10-logging-monitoring.md#L360) vs [OWASP skill `SKILL.md`](../../.agents/skills/netsuite-owasp-secure-coding/SKILL.md#L1380), [SAFE guide, security reference](../../.agents/skills/netsuite-sdf-safe-guide/references/11-security-best-practices.md#L173)
- **Results or issue:** none
- **Decision:** A recommendation conflict. `SKILL.md` outranks its reference, so logging the stack is allowed, and no rule reports it; a rule that did could only be in no preset. `noStackInResponse` covers responses, not logs.

### C-025

- **Status:** verified
- **Contradiction:** Can a client script call `record.load`? The upgrade skill says `N/record` load and save are for server-side scripts only; Oracle's `N/record` page lists `record.load` for client and server scripts and `record.load.promise` for client scripts.
- **Sources:** [upgrade skill, breaking changes](../../.agents/skills/netsuite-suitescript-upgrade/references/breaking-changes.md#L522) vs [Oracle N/record](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4267255811.html)
- **Results or issue:** [client-record-load](results/client-record-load.md), [client-record-save](results/client-record-save.md), #236
- **Decision:** `record.load` and `record.load.promise` both load the record in a client script (console and deployed `pageInit`, 2026.2), and `record.save`, `record.submitFields`, `save.promise` and `record.delete` work there too (deployed `pageInit`): Oracle is right and the upgrade skill is wrong about load and save. No rule depends on it.

### C-026

- **Status:** verified
- **Contradiction:** Does SuiteScript 2.0 accept `const`? The upgrade skill's conversion guide says `const`/`let` are not available in 2.0; Oracle's const page runs `const` in a 2.0 script, where a reassignment is silently ignored.
- **Sources:** [upgrade skill, conversion guide step 2c](../../.agents/skills/netsuite-suitescript-upgrade/references/conversion-guide.md#L81) vs [Oracle, Reassignment of const Variables](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/subsect_159526447278.html)
- **Results or issue:** [es2015-syntax-in-2-0-entry](results/es2015-syntax-in-2-0-entry.md), #187
- **Decision:** Rhino accepts `const` in a 2.0 or 2.x entry script at every step (upload, script record creation, SDF deploy, run), as a function-scoped binding whose reassignment is silently ignored (hand check, 2026.2): Oracle's const page is right, the upgrade skill is wrong about `const`; `let` fails. `noModernSyntaxInSuiteScript20` does not report a bare `const`, since it does not fail.

### C-027

- **Status:** verified
- **Contradiction:** Is a reserved word as a property name (`{extends: 'test'}`) a SyntaxError in 2.1? Oracle says yes; ECMAScript 5.1 and later allow reserved words as property names, and Biome parses it.
- **Sources:** [Oracle, Reserved Words as Identifiers](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/subsect_158755288674.html) vs [ECMAScript, IdentifierName in property names](https://tc39.es/ecma262/#prod-PropertyName)
- **Results or issue:** [reserved-word-property](results/reserved-word-property.md), #239
- **Decision:** Oracle is wrong for property names: `{ extends: 1 }` and the other reserved words as keys work in 2.1; `var extends` is a SyntaxError. Biome already reports reserved-word bindings, so no plugin rule.

### C-028

- **Status:** verified
- **Contradiction:** What does `toLocaleDateString` return on the server? Oracle's date page calls `toLocalDateString` (no such method; the troubleshooting page says `toLocaleDateString()`), its sample does not parse, and `Date.UTC(2012, 12, 21, 12)` is 21 January 2013, not the "December 21, 2012" it prints. It says locale and options are ignored in 2.0 and 2.1.
- **Sources:** [Oracle, Formats for Converting Dates to Local Date Strings](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/subsect_159526522746.html) vs [Oracle, Troubleshooting SuiteScript 2.1 Migration Issues](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/article_0827015351.html)
- **Results or issue:** [date-locale-string](results/date-locale-string.md), [server-locale-date](results/server-locale-date.md), [server-locale-timezone](results/server-locale-timezone.md), [format-parse-timezone](results/format-parse-timezone.md), [format-parse-locale-methods](results/format-parse-locale-methods.md), #239, #192, #296
- **Decision:** In 2.1 `toLocaleDateString()` gives `12/21/2012` (en-US) and a locale and options are honoured: both of Oracle's 2.1 claims are wrong. In 2.0 (hand check) it gives `December 21, 2012` and ignores a locale and options, as Oracle says. Without a `timeZone` option the 2.1 methods render in a fixed server zone (America/Los_Angeles) even when the running user's preference is another zone, and still with the company's time zone set to Central; only `N/format` follows the preference. A `Date` from `format.parse` with a `timezone` holds the true instant but `toLocaleDateString()`, `toLocaleTimeString()` and `toLocaleString()` render it in the same server zone ([format-parse-timezone](results/format-parse-timezone.md), [format-parse-locale-methods](results/format-parse-locale-methods.md)). `noServerLocaleDateString` (D-09) reports them in server scripts as `warn`, in `recommended` (maintainer decision, 2026-12-16).

### C-029

- **Status:** verified
- **Contradiction:** What does a RESTlet return for a string? The post page says 2.0 adds `JSON.stringify` to the returned value and 2.1 does not; the return-type page says 2.0 returns a string where 2.1 returns an object, and its prose and sample disagree on the method and header involved. The upgrade skill says RESTlets "return JSON by default; return a string for plain text responses".
- **Sources:** [Oracle, String Differences for RESTlet Post Method](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/subsect_159526606165.html) vs [Oracle, RESTlet Return Type Difference](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/subsect_159709238413.html) vs [upgrade skill, script type changes](../../.agents/skills/netsuite-suitescript-upgrade/references/script-type-changes.md#L567)
- **Results or issue:** [restlet-string-return](results/restlet-string-return.md), #239
- **Decision:** Hand check: a 2.0 RESTlet JSON-encodes a returned string again for an `application/json` request (GET and POST); 2.1 sends it as is; `text/plain` and returned objects are the same in both. The post page is right. `noRestletStringReturn` reports a returned string in 2.0/2.x-tagged RESTlets.

### C-030

- **Status:** verified
- **Contradiction:** Is a SuiteScript 2.1 script strict without `'use strict'`? The strict-mode page's prose says an undeclared assignment throws in 2.1; its only sample uses the directive.
- **Sources:** [Oracle, Strict Mode](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/subsect_159526433919.html)
- **Results or issue:** [strict-mode](results/strict-mode.md), #239
- **Decision:** No: 2.1 is sloppy without the directive (an undeclared assignment creates a global) and strict with it (`ReferenceError`). Native `noUndeclaredVariables` is on in `recommended` after a legacy false-positive check.

### C-031

- **Status:** verified
- **Contradiction:** `action.getBulkStatus`, `certificateControl.lock` and `unlock`, `keyControl.lock` and `unlock`: Oracle's module pages list them as methods; the type definitions do not declare them.
- **Sources:** [`N/action`](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_1510761537.html), [`N/certificateControl`](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_1547247950.html), [`N/keyControl`](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_1557413213.html) vs `@hitc/netsuite-types` 2026.2.11 (`N/action.d.ts`, `N/certificateControl.d.ts`, `N/keyControl.d.ts`: no such member)
- **Results or issue:** [module-member-gaps](results/module-member-gaps.md)
- **Decision:** Each exists at runtime (a function). Member gaps in `scripts/typings-gaps.ts` add them, so `noUnknownModuleMember` does not report them.

### C-032

- **Status:** verified
- **Contradiction:** Enums Oracle's module pages list that the type definitions declare without exporting or do not declare: `https.HashAlg`, eight `llm` enums, `machineTranslation.Language`, `query.PeriodAdjustment`, `PeriodCode` and `PeriodType`, five `sftp` constants, `task.ActionCondition`, `recognition.TaskStatus` and `TaskType`, eighteen `workbook` enums.
- **Sources:** [`N/https`](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4418229131.html), [`N/llm`](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/article_9123730083.html), [`N/machineTranslation`](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/article_3151132758.html), [`N/query`](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_1510275060.html), [`N/sftp`](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4617004932.html), [`N/task`](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4345787858.html), [`N/task/accounting/recognition`](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_1554472720.html), [`N/workbook`](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/article_159006350818.html) vs `@hitc/netsuite-types` 2026.2.11 (a `declare enum` with no export, or no declaration: `llm.ReasoningEffort`, the `sftp` constants, `https.HashAlg`, `recognition.TaskStatus` and `TaskType`)
- **Results or issue:** [module-member-gaps](results/module-member-gaps.md), and for the values [module-enum-entries](results/module-enum-entries.md), [module-enum-entries-writing](results/module-enum-entries-writing.md), [query-type-members](results/query-type-members.md), [query-type-members-more](results/query-type-members-more.md) and [query-type-members-administrator](results/query-type-members-administrator.md)
- **Decision:** Each exists at runtime (`https.HashAlg` holds MD5, SHA1, SHA256 and SHA512, per [https-securestring-hash](results/https-securestring-hash.md)). Member gaps in `scripts/typings-gaps.ts` list each one (the full list is there), so `noUnknownModuleMember` does not report them. Their members are not in the typings data, so no rule checks them. [module-enum-entries](results/module-enum-entries.md) also shows members that five enums the type definitions do export lack (`error.Type`, `i18n.Country`, `query.SortLocale`, `query.Type`, `runtime.ContextType`); enum-member gaps in the same file add those of the other four, so `noInvalidEnumMember` does not report them. It does not check `query.Type`, whose members changed with the role's permissions in our runs ([query-type-members](results/query-type-members.md), [query-type-members-more](results/query-type-members-more.md) and [query-type-members-administrator](results/query-type-members-administrator.md)) and, says [Oracle's page](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_1510878994.html), also depend on the account and its enabled features (not tested). Nor does it check `Currency` of `N/format/i18n`, whose values depend on the company, say the type definitions.

### C-033

- **Status:** verified
- **Contradiction:** Which SuiteScript versions can implement the Custom GL Lines and Email Capture plug-ins? Oracle's "Available Core Plug-ins" table lists both as "SuiteScript 1.0" only, while Oracle's "SuiteScript 2.1 JSDoc Tags" page lists `CustomGLPlugin` and `EmailCapturePlugin` among the `@NScriptType` values of SuiteScript 2.1.
- **Sources:** [Oracle Available Core Plug-ins](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/bridgehead_3994865673.html) vs [Oracle JSDoc tags](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/bridgehead_4387808822.html)
- **Results or issue:** [sdf-validate-tags](results/sdf-validate-tags.md), [nscripttype-value-case](results/nscripttype-value-case.md), [custom-gl-plugin-21](results/custom-gl-plugin-21.md), #209, #210, #236, #192
- **Decision:** SDF created a 2.1 Custom GL Lines plug-in implementation (script record `apiversion` 2.1, type `CUSTOMGLLINES`), and once configured and enabled it ran on a journal save and added lines (hand check), so the JSDoc tags page is right about that one and the "Available Core Plug-ins" table is wrong. Email Capture is rejected for 2.1 at upload and at SDF creation ("Unsupported script type"). `ConsolidatedRateAdjustorPlugin`, `PromotionsPlugin` and `ShippingPartnersPlugin`, which the JSDoc tags page also lists, are rejected at upload in the sandbox; SDF creation of each needs an account feature that is off there, so it was not tried. The page is wrong about Email Capture; a refusal where a feature is off does not show it is wrong about the other three (ADR 0016, amendment 2026-12-20). Of the other values in NetSuite's tag value list, `BankStatementParserPlugin` and `PlatformExtensionPlugin` are rejected for 2.1 at upload and at SDF creation, `AdvancedRevRecPlugin` at upload (SDF needs a feature that is off), and `BankConnectivityPlugin` and `WebApplication` at upload (no SDF script object exists for them) (second round, 2026-12-20). Maintainer decision (2026-12-20, #265): a type confirmed to exist is allowed, so `requireScriptType` accepts `CustomGLPlugin`, `ConsolidatedRateAdjustorPlugin`, `PromotionsPlugin`, `ShippingPartnersPlugin`, `AdvancedRevRecPlugin`, `BankConnectivityPlugin`, `WebApplication`, `FiConnectivityPlugin` and `FiParserPlugin`; it reports `EmailCapturePlugin`, `BankStatementParserPlugin` and `PlatformExtensionPlugin` as invalid, and in a 2.1 file `noUnsupportedScriptType` (`minimal`) reports them instead (#192, #257), since NetSuite does not support them in 2.1 with no feature involved. `BankConnectivityPlugin` joins them in a 2.1 file (fifth review of #265): the one feature Oracle says it needs, Server SuiteScript, was on when upload refused it; it stays valid in 2.0 and 2.x files, as Oracle's only sample is 2.0. `noOldApiVersion` reports an old `@NApiVersion` on every file (ADR 0004).

### C-034

- **Status:** verified
- **Contradiction:** Is `@NApiVersion 1.0` a value NetSuite accepts? The upgrade skill's detection algorithm reads it as "CONFIRMED SS1.0". Oracle's "Entry Point Script Validation Error Reference" says INVALID_API_VERSION is raised on upload for any other value than "2.0, 2.1, 2.x, and 2.X".
- **Sources:** [upgrade skill, detection algorithm](../../.agents/skills/netsuite-suitescript-upgrade/SKILL.md#L115) vs [Oracle validation errors](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4503568059.html)
- **Results or issue:** [sdf-validate-tags](results/sdf-validate-tags.md), #209
- **Decision:** SDF uploaded a file tagged `@NApiVersion 1.0` and validated it as a SuiteScript 1.0 script (it asked for 1.0's `defaultfunction` and warned about 1.0 files), with no INVALID_API_VERSION: the skill (Tier 1) is right. `requireValidApiVersion` accepts 1.0 and `noOldApiVersion` reports it as `warn` with the upgrade pointer.

### C-035

- **Status:** not testable
- **Contradiction:** How severe are some OWASP pitfalls? The OWASP skill rates each pitfall twice, and some ratings differ: `innerHTML` with untrusted data is High in `SKILL.md` (OSCP-012) and Medium in its quick reference (P07); stack traces returned to the client are Medium in `SKILL.md` (OSCP-021, verbose errors) and High in the quick reference (P32); `Math.random()` for tokens is High in `SKILL.md` (OSCP-025) and Medium in the quick reference (P29); IDOR is Critical (OSCP-016) and High (P36); path traversal is Critical (OSCP-029) and High (P15); logging PII is Critical (OSCP-043) and High (P18); a weak CSP is Medium (OSCP-037, P19) while the security checklist rates a CSP header on every Suitelet response CRITICAL (item 81).
- **Sources:** [OWASP skill `SKILL.md`](../../.agents/skills/netsuite-owasp-secure-coding/SKILL.md#L939) vs [its `quick-reference.md`](../../.agents/skills/netsuite-owasp-secure-coding/quick-reference.md#L641)
- **Results or issue:** none
- **Decision:** A conflict about a rating, not about advice: both files give the same advice, so it limits no rule's preset. `SKILL.md` outranks the quick reference, so its ratings set the level under ADR 0013: `noUnsanitizedHtml` is `error`, `noStackInResponse` is `warn`, and `noInsecureRandom`, which reports `Math.random()` for a token, is `error`. The full read of the skill (1.0 review) added the last four; they move no level: `noRequestDrivenAccess` and `noSensitiveLog` stay `error`, and `noUnsafeCsp` stays `warn` (the checklist item is about a missing CSP, and `SKILL.md` outranks the appendix).

### C-036

- **Status:** verified
- **Contradiction:** Does reading a sublist line one past the last throw? The upgrade skill's breaking-changes sample (a standard-mode `rec`, `for (let i = 1; i <= lineCount; i++)` with `line: i`) says it "errors on last" and that off-by-one errors cause `SSS_INVALID_SUBLIST_OPERATION`; the type definitions say `getSublistValue` on a line that does not exist gives `undefined` in standard mode and throws `SSS_INVALID_SUBLIST_OPERATION` only in dynamic mode and in the browser.
- **Sources:** [upgrade skill, breaking changes](../../.agents/skills/netsuite-suitescript-upgrade/references/breaking-changes.md#L157) vs [headintheclouddev `N/record` `getSublistValue`](https://github.com/headintheclouddev/typings-suitescript-2.1/blob/47f906986ddf44e251ca91c10fdddeb88bb54a57/N/record.d.ts#L765-L775)
- **Results or issue:** [record-sublist-line-index](results/record-sublist-line-index.md)
- **Decision:** The type definitions are right: a read past the last line gives `undefined` in standard mode and throws `SSS_INVALID_SUBLIST_OPERATION` in dynamic mode, so the skill's standard-mode sample does not error. `noOneBasedSublistLoop` does not depend on it: the loop is wrong either way (it skips line 0), and its message does not claim a throw. `noFindLineGreaterThanZero` cites the same page for the verified 0 and -1 returns.

### C-037

- **Status:** verified
- **Contradiction:** How many governance units do `search.lookupFields`, `record.load`, `record.submitFields` and `search.create` cost? The SAFE guide says `lookupFields` costs 1 and `load` and `submitFields` 2, 5 or 10 (custom, non-transaction, transaction record), and its governance reference prices a customer `submitFields` at 4; Oracle's `search.lookupFields` page says 1 unit; the upgrade skill's breaking-changes reference says `lookupFields` 5, `load` 10 and `submitFields` 10. For `search.create` the SAFE guide says 0 in `SKILL.md` and 5 in its custom tool appendix, which also prices every `load` at 5, and the upgrade skill says 10.
- **Sources:** [SAFE guide, pitfall 47](../../.agents/skills/netsuite-sdf-safe-guide/SKILL.md#L1736), [SAFE guide, API costs](../../.agents/skills/netsuite-sdf-safe-guide/SKILL.md#L2408), [SAFE guide, governance reference](../../.agents/skills/netsuite-sdf-safe-guide/references/02-governance-usage-units.md#L332), [SAFE guide, search costs](../../.agents/skills/netsuite-sdf-safe-guide/SKILL.md#L2422), [SAFE guide, custom tool appendix](../../.agents/skills/netsuite-sdf-safe-guide/references/appendices/appendix-customtool-runtime.md#L712), [Oracle `search.lookupFields`](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4345776651.html) vs [upgrade skill, governance changes](../../.agents/skills/netsuite-suitescript-upgrade/references/breaking-changes.md#L607)
- **Results or issue:** [governance-lookup-fields](results/governance-lookup-fields.md), [governance-customer-writes](results/governance-customer-writes.md), [governance-load-transaction](results/governance-load-transaction.md), #192
- **Decision:** On a customer `lookupFields` cost 1 unit and `load` 5; on a custom record `submitFields` 2, `lookupFields` 1 and `load` 2, as the SAFE guide says; the upgrade skill's 5 and 10 are wrong there. On a sales order, an invoice and a journal entry `load` cost 10 and `lookupFields` 1, as the SAFE guide says too. On a customer `submitFields` cost 5, for one field or two, `create` 5, the `save` of a new one 10 and `delete` 10: the figures of the SAFE guide's `SKILL.md`, so the 4 in its governance reference is wrong. `search.create` cost 0 in a RESTlet, and so did `run()`; the first `getRange()` cost 10. So the 0 in `SKILL.md` is right and the upgrade skill's 10 is wrong; the appendix's 5 did not hold in a RESTlet, and a custom tool, which it is about, was not measured. Not measured: `create`, `save`, `submitFields` and `delete` on a transaction, and the `save` of a loaded customer (a workflow in the sandbox locked the record). `noRecordLoadForLookup` and `noRecordLoadForFieldUpdate` follow the SAFE guide's recommendation, and their messages state no unit counts.

### C-038

- **Status:** not testable
- **Contradiction:** Should a script hard-code a `scriptlet.nl` path? SAFE pitfall 102 says to build Suitelet URLs with `url.resolveScript()`; the OWASP skill's redirect allowlist sample, marked GOOD, hard-codes `scriptlet.nl` paths with numeric script ids, and the SAFE guide's UIF SPA reference posts to a hard-coded `scriptlet.nl` path.
- **Sources:** [SAFE guide, pitfall 102](../../.agents/skills/netsuite-sdf-safe-guide/SKILL.md#L1804) vs [OWASP skill, header injection sample](../../.agents/skills/netsuite-owasp-secure-coding/SKILL.md#L511), [SAFE guide, UIF SPA reference](../../.agents/skills/netsuite-sdf-safe-guide/references/12-uif-spa-best-practices.md#L1444)
- **Results or issue:** none
- **Decision:** Code samples, not advice, so this is not a recommendation conflict: pitfall 102 stands, and `noHardcodedAccountUrls` reports relative `scriptlet.nl` and `restlet.nl` paths too, as `warn` in `recommended`.

### C-039

- **Status:** not testable
- **Contradiction:** May a Suitelet load a record by an id taken from the request without a check? The OWASP skill's OSCP-016 says no (IDOR, Critical); its OSCP-021 examples, bad and good, call `record.load({ type: 'salesorder', id: context.request.parameters.id })` unchecked. References/04's Example 8 (a GOOD sample) and references/05's GOOD example do the same.
- **Sources:** [OWASP skill, OSCP-016](../../.agents/skills/netsuite-owasp-secure-coding/SKILL.md#L1110) vs [its OSCP-021 examples](../../.agents/skills/netsuite-owasp-secure-coding/SKILL.md#L1361)
- **Results or issue:** none
- **Decision:** OSCP-021's load is a code sample about error messages, not advice, so this is not a recommendation conflict: OSCP-016's advice stands. `noRequestDrivenAccess` reports that load as `error`, in no preset because it can't see a check made elsewhere (ADR 0005). The two GOOD samples, found by the full read of the skill (1.0 review), are code samples too.

### C-040

- **Status:** verified
- **Contradiction:** Which key does `SecureString.hmac` take? Oracle's method page types `options.key` as a `crypto.SecretKey` or an `https.SecureString` and describes it as "A key returned from https.createSecretKey(options)"; the type definitions accept a `SecretKey` only.
- **Sources:** [`SecureString.hmac`](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_459579406737.html) vs `@hitc/netsuite-types` 2026.2.11 (`N/https.d.ts`, `HmacOptions.key`)
- **Results or issue:** [https-securestring-hash](results/https-securestring-hash.md), [crypto-api-secret](results/crypto-api-secret.md), #230
- **Decision:** Oracle's page is right: `SecureString.hmac` takes a `SecretKey` or a `SecureString` key. A `SecureString` key also needs `keyEncoding` (`SSS_MISSING_REQD_ARGUMENT` without it), which neither source names. No rule depends on it; the type definitions gap is drafted for the maintainer.

### C-041

- **Status:** verified
- **Contradiction:** Is the `@NScriptType` value case-sensitive? Oracle's "SuiteScript 2.1 Anatomy of a Script" page says "The value isn't case sensitive"; Oracle's "SuiteScript 2.1 JSDoc Tags" page lists every value in Pascal case, and an SDF deploy first seemed to reject `@NScriptType suitelet`.
- **Sources:** [Oracle Anatomy of a Script](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_1510274310.html) vs [Oracle JSDoc tags](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/bridgehead_4387808822.html)
- **Results or issue:** [nscripttype-value-case](results/nscripttype-value-case.md), [sdf-validate-tags](results/sdf-validate-tags.md), #236, #192
- **Decision:** The Anatomy page is right: canonical, lower-case and upper-case values behave the same in SDF validation and creation, File Cabinet upload and a script record made in the UI, for every type NetSuite accepts. The earlier SDF rejection was an artifact: SDF reads the first `@NScriptType` in the block, and the file's description mentioned it. `requireScriptType` accepts any case and reports a second `@NScriptType` in a block. Tag names are read without regard to case too (`@NAPIVersion`, `@nscripttype`).

### C-042

- **Status:** verified
- **Contradiction:** Does SuiteQL take `FETCH` and `OFFSET`? The SAFE guide's SuiteQL syntax reminders say to limit rows with `FETCH FIRST N ROWS ONLY` or `ROWNUM`, and its pitfall 46 says to page with "SuiteQL with OFFSET"; the AI connector skill says "No OFFSET/FETCH" and to paginate with `ROWNUM`.
- **Sources:** [SAFE guide, SuiteQL syntax reminders](../../.agents/skills/netsuite-sdf-safe-guide/references/appendices/appendix-perf-queries.md#L484) and [pitfall 46](../../.agents/skills/netsuite-sdf-safe-guide/SKILL.md#L1735) vs [AI connector skill, SuiteQL checklist](../../.agents/skills/netsuite-ai-connector-instructions/SKILL.md#L248)
- **Results or issue:** [suiteql-syntax](results/suiteql-syntax.md), [suiteql-fetch-union](results/suiteql-fetch-union.md), [suiteql-fetch-union-more](results/suiteql-fetch-union-more.md), [suiteql-offset-params](results/suiteql-offset-params.md), [suiteql-offset-paged](results/suiteql-offset-paged.md), [suiteql-rownum-paging](results/suiteql-rownum-paging.md), #400, #403
- **Decision:** `FETCH FIRST n ROWS ONLY` works on a query with no set operator, so the SAFE guide's syntax reminders are right there. Directly after a `UNION`, `UNION ALL`, `INTERSECT` or `MINUS` it is ignored without an error and every row comes back; it limits the set when the set is in a subquery and `FETCH` stands outside it. A bound `FETCH FIRST ?` fails to parse, with or without a set. A literal `OFFSET` runs but is ignored without an error, in `runSuiteQL`, in `runSuiteQLPaged` and in a subquery, so paging with it would return the first rows each time; a bound `OFFSET ?` fails to parse. Nested `ROWNUM` paging works, with literals and with `params`. So the AI connector skill is right to avoid `OFFSET` and pitfall 46 is wrong (reported to Oracle in [netsuite-suitecloud-sdk#1213](https://github.com/oracle/netsuite-suitecloud-sdk/issues/1213)). This entry said until 2026-12-25 that `OFFSET` works. `noSuiteQLOffset` reports a literal `OFFSET` and one with an interpolated or concatenated value, not a bound one. `noSuiteQLFetchAfterUnion` reports a `FETCH` that is ignored, and its page says which forms were tested; `noSuiteQLLimit` suggests `FETCH FIRST` or `ROWNUM` in place of `LIMIT`, which fails to parse.

### C-043

- **Status:** verified
- **Contradiction:** Which modules' promise APIs work in a SuiteScript 2.1 server script? Oracle's "Promises in SuiteScript 2.1 Server Scripts" page says only `N/dataStore`, `N/http`, `N/https`, `N/llm`, `N/query`, `N/search` and `N/transaction`, and that other modules' promise APIs result in an error; the type definitions declare `.promise` members on other modules, `N/record` and `N/email` among them, and the installed type definitions' `email.send.promise` comment says it works on the server (verified in the type definitions' own repository at 2026.2).
- **Sources:** [Oracle, Promises in SuiteScript 2.1 Server Scripts](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/subsect_24165317531.html) vs [type definitions (`N/record`)](https://github.com/headintheclouddev/typings-suitescript-2.1/blob/877ba62188802b1c2bdaae0b95ee33d069d14105/N/record.d.ts)
- **Results or issue:** [server-promise-members](results/server-promise-members.md), [server-promise-members-suitelet](results/server-promise-members-suitelet.md), [server-promise-members-scheduled](results/server-promise-members-scheduled.md), [server-promise-members-mapreduce](results/server-promise-members-mapreduce.md), [server-promises-other-modules](results/server-promises-other-modules.md), [server-promises-record](results/server-promises-record.md), [server-promises](results/server-promises.md), [server-promises-modules](results/server-promises-modules.md), #192
- **Decision:** Oracle's list is wrong for most modules: the platform decides by whether the member exists. The server's own list ([server-promise-members](results/server-promise-members.md)), identical in RESTlet, Suitelet, Scheduled and Map/Reduce scripts and complete for module-level functions, has `.promise` members on 21 modules, 15 of them unlisted (`N/record`, `N/email`, `N/action`, `N/dataset`, `N/documentCapture`, `N/machineTranslation`, `N/currentRecord` and more), and none on the module-level functions of `N/dataStore` (`getCollection`, `getDatastore`), which Oracle lists. Object methods (a `dataStore` collection's, `Record.save`) were not read: unverified. Other server script types (User Event, Workflow Action, Mass Update, plug-ins and the rest) were not run: the maintainer accepts the list for them as an extrapolation (unverified; four types on the same engine matched byte for byte), and the rule still reports there. Every unlisted promise form called resolved or rejected as its synchronous call did; a missing member (`N/file`, `N/render`) throws a TypeError. `noUnsupportedServerPromise` now reports only a `.promise` the server's list lacks (maintainer decision); a module the list does not cover is not reported.

### C-044

- **Status:** verified
- **Contradiction:** Does `search.createColumn` take a field id in place of its options object? The upgrade skill says SuiteScript 2.1 "uses a single options object with named properties" and that "positional parameters don't work" (its example is `record.load('customer', 456)`; it does not name `createColumn`); Oracle's `search.createColumn(options)` page and the type definitions document only the options object, while `search.create`'s `columns` takes field id strings.
- **Sources:** [Upgrade skill, breaking changes 2](../../.agents/skills/netsuite-suitescript-upgrade/references/breaking-changes.md#L65) vs [Oracle, search.createColumn(options)](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4345776927.html) and [search.create(options)](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4345171487.html)
- **Results or issue:** [search-createcolumn-string](results/search-createcolumn-string.md), #237, #192
- **Decision:** The skill's claim is false for `createColumn`: `createColumn('entityid')` builds the same column as `createColumn({ name: 'entityid' })`, a second argument is read as the join, and a search with such columns returns the same rows and values. The skill's recommendation (use the options object) stands, so `noPositionalOptions` no longer reports a string to `createColumn` and `noPositionalCreateColumn` reports it as `warn`, in `recommended`.

### C-045

- **Status:** not testable
- **Contradiction:** May a script log an `https` response body? The OWASP skill's references/05 and 10 mark `log.debug('Full Response', response.body)` and `log.error('API Error', response.body)` BAD and say "Never log response body"; its references/02 and 10 GOOD samples log `response.body` (in a template, or a sanitised 200-character preview).
- **Sources:** [OWASP skill references/10](../../.agents/skills/netsuite-owasp-secure-coding/references/10-logging-monitoring.md#L388) vs [its references/02](../../.agents/skills/netsuite-owasp-secure-coding/references/02-authentication-session.md#L111)
- **Results or issue:** none
- **Decision:** The GOOD samples are code samples, not advice, so this is not a recommendation conflict, and no platform claim is involved. `noSensitiveLog` does not report `response.body` today (a member read); whether to report it when logged whole is the maintainer's decision (1.0 review).

### C-046

- **Status:** not testable
- **Contradiction:** Is a bare `https:` script source wrong in a CSP? The OWASP skill's CSP appendix marks `script-src 'self' https:` WRONG; its references/09 marks GOOD a policy with `script-src 'nonce-...' 'strict-dynamic' https:`.
- **Sources:** [OWASP skill CSP appendix](../../.agents/skills/netsuite-owasp-secure-coding/references/appendices/appendix-csp-header-templates.md#L249) vs [its references/09](../../.agents/skills/netsuite-owasp-secure-coding/references/09-client-side-security.md#L143)
- **Results or issue:** none
- **Decision:** Both hold under CSP Level 3, a browser fact: with `'strict-dynamic'` and a nonce or hash, a browser ignores host and scheme sources, so `https:` is harmless there and dangerous without them. `noUnsafeCsp` follows that: it reports `https:` and `*` except next to `'strict-dynamic'` with a nonce or hash. Labelled not testable here because it is not NetSuite behaviour: the CSP Level 3 specification settles it, and only a browser test (not run) could call it verified. It backs only `noUnsafeCsp`, which is opt-in (in no preset).

### C-047

- **Status:** verified
- **Contradiction:** Does `file.create` honour a path in `name`? The OWASP skill says a name taken from the request "Could be: "../../malicious.html"" and that path traversal sequences "escape the intended directory"; the type definitions call `name` "The file name" and `folder` "The internal ID of the folder used when the file is saved", so where the file goes is the folder's alone.
- **Sources:** [OWASP skill references/07](../../.agents/skills/netsuite-owasp-secure-coding/references/07-file-upload-download.md#L418) vs [type definitions](https://github.com/headintheclouddev/typings-suitescript-2.1/blob/877ba62188802b1c2bdaae0b95ee33d069d14105/N/file.d.ts#L77)
- **Results or issue:** [file-create-name-traversal](results/file-create-name-traversal.md), #192
- **Decision:** Verified (RESTlet, 2026.2): every path-like name (`a/b`, `../` and `..\` inside or leading, `/SuiteScripts/...`) saved in the folder passed as `folder`, with the name kept literally; nothing was saved where the name points. So `name` cannot choose the folder and the type definitions hold. `noRequestDrivenAccess` still reports a request-driven `name` (the skill's advice to sanitise it stands: the caller picks the name) with its message unchanged, which quotes the skill and claims nothing about where the file is saved.

### C-048

- **Status:** verified
- **Contradiction:** Is a `JSESSIONID` header set on an `N/https` request discarded? Oracle's "General Blocked HTTPS Headers" list says values set for it "are discarded", with Connection, Content-Length, Host, Trailer, Transfer-Encoding, Upgrade and Via; through `https.requestSuitelet` the value set reached the target unchanged, while the other seven did not.
- **Sources:** [Oracle, N/https Module, General Blocked HTTPS Headers](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4418229131.html) vs the verified behavior
- **Results or issue:** [https-blocked-headers](results/https-blocked-headers.md), [https-get-headers-harmless](results/https-get-headers-harmless.md), [https-request-headers-harmless](results/https-request-headers-harmless.md), #192
- **Decision:** Verified for `https.requestSuitelet` (Suitelet, hand check), `https.get` and `https.request` (method GET; RESTlet probes against a public echo, with the `-host-length` and `-chunked` pages beside each) at 2026.2: `JSESSIONID` passes through; the other seven are discarded silently. The maintainer dropped `JSESSIONID` from `noBlockedHttpsHeader`, which keeps the seven as `error`. `https.post`, `https.put` and `https.delete` discard the seven too ([https-post-put-delete-headers](results/https-post-put-delete-headers.md)); `JSESSIONID` was not sent with them. The other methods are untested.

### C-049

- **Status:** verified
- **Contradiction:** Do `https.createSecretKey` and `https.createSecureString` have a `.promise` form? The type definitions declare `promise` on both; Oracle's `N/https` module page lists a promise form for `delete`, `get`, `post`, `put`, `request`, `requestRestlet` and `requestSuitelet`, and none for either.
- **Sources:** [type definitions (`N/https`)](https://github.com/headintheclouddev/typings-suitescript-2.1/blob/877ba62188802b1c2bdaae0b95ee33d069d14105/N/https.d.ts#L68-L76) vs [`N/https`](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4418229131.html)
- **Results or issue:** [server-promise-members](results/server-promise-members.md), [server-promise-members-suitelet](results/server-promise-members-suitelet.md), [server-promise-members-scheduled](results/server-promise-members-scheduled.md), [server-promise-members-mapreduce](results/server-promise-members-mapreduce.md), #192
- **Decision:** Neither exists in a server script: read directly in RESTlet, Suitelet, Scheduled and Map/Reduce scripts, each `.promise` is `undefined`, so a call throws a TypeError. The type definitions are wrong (client scripts not checked; reported upstream as [typings-suitescript-2.1#495](https://github.com/headintheclouddev/typings-suitescript-2.1/issues/495)). `noUnsupportedServerPromise` reports both in a server script, as it reports any `.promise` the server's list lacks.

### C-050

- **Status:** verified
- **Contradiction:** What does a log call with no `title` key show? Oracle's `log.debug` page says that if you set `title` to `null` or an empty string, "or omit it, the word 'Untitled' appears for the log entry"; with the key left out, the log stored the options object as JSON in the title and no details.
- **Sources:** [Oracle, log.debug](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4430385329.html) vs the verified behavior
- **Results or issue:** [log-title-length](results/log-title-length.md), [log-blank-title](results/log-blank-title.md), #310, #317
- **Decision:** Verified for `log.audit` in a RESTlet, and for `audit`, `debug`, `error` and `emergency` in both call forms in a Suitelet, at 2026.2: Oracle is right for an empty string and `null` (and `undefined` does the same), and wrong for a left-out title, where the details move into the title as JSON and the details are left empty. `requireLogTitle` reports all four, and its message says what each one stores (#314).

### C-051

- **Status:** not testable
- **Contradiction:** Does a module path carry a file extension? Oracle's "Custom Module Dependency Paths" page says "Don't use file extensions in the path." under absolute, relative and bundle virtual paths, but its own table shows `/.bundle/<bundle id>/SS2_CustomModuleTest.js/` as a bundle virtual path.
- **Sources:** [Oracle, Custom Module Dependency Paths](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4430268304.html) vs its own path type table
- **Results or issue:** [amd-module-loading](results/amd-module-loading.md), [require-n-module-js-extension](results/require-n-module-js-extension.md), #315, #361
- **Decision:** An example, not advice, so this is not a recommendation conflict: the advice stands, and `noModuleExtensions` follows it in `recommended`, as `warn` for a file of your own: a path with `.js` loads the same module (verified for a relative path; a bundle path was not tested). A built-in module, which the page does not cover, is an `error`: of `N/x` and `N/x.js` only one had loaded when `require` returned, for ten modules in a RESTlet.

### C-052

- **Status:** verified
- **Contradiction:** Can `record.submitFields` update a transaction's body fields, such as `trandate` and `shippingcost`, that the records reference says it cannot? Oracle's records reference marks them `nlapiSubmitField: false` and says that attribute is "Whether the field can be updated through `submitFields()`"; `submitFields` saved them.
- **Sources:** [records reference](../../.agents/skills/netsuite-suitescript-records-reference/SKILL.md#L56) vs the verified behavior
- **Results or issue:** [submit-fields-transaction-body](results/submit-fields-transaction-body.md), [submit-fields-orders](results/submit-fields-orders.md), #317, #323
- **Decision:** Verified on an estimate in a RESTlet at 2026.2: `trandate` (a `Date` or a string in the user's format) and `shippingcost` are saved, alone and in one call. On a sales order `class`, `department`, `fob`, `location`, `message`, `otherrefnum`, `shipcomplete`, `shipdate`, `shippingcost`, `terms` and `trandate` are saved, and on a purchase order the same ones but `shipcomplete` and `shippingcost`, plus `duedate` and `shipmethod`, there with `ignoreMandatoryFields: true`, because a mandatory field of the order was empty. The reference is wrong for all of these; the other fields it marks that way and other transaction types were not tested. `noRecordLoadForFieldUpdate` keeps reporting them.

### C-053

- **Status:** verified
- **Contradiction:** Can a custom tool script use `N/http` and `N/https`? The SAFE guide says they "are NOT supported" and that including them fails with "Couldn't load modules in the custom tool script because it uses unsupported modules."; Oracle's custom tool page says both "are supported, but requests are limited to permitted URLs", its error messages page gives "N/llm or N/sftp" as the examples for that same error, and its network access page describes "custom tools that send HTTP or HTTPS requests".
- **Sources:** [SAFE guide, pitfall 83](../../.agents/skills/netsuite-sdf-safe-guide/SKILL.md#L1772), [custom tool runtime appendix](../../.agents/skills/netsuite-sdf-safe-guide/references/appendices/appendix-customtool-runtime.md#L130) vs [Oracle, SuiteScript 2.1 Custom Tool Script Type](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/article_1185045525.html), [Custom Tool Script Requirements](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/subsect_13192014863.html), [Custom Tool Script Error Messages](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/subsect_0804032431.html), [Configuring Network Access for Custom Tools](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/subsect_1201031126.html)
- **Results or issue:** [custom-tool-modules](results/custom-tool-modules.md), #323
- **Decision:** Verified at 2026.2 for a module listed in `define()`: a custom tool that loads `N/http` or `N/https` runs, and one that loads `N/llm` or `N/sftp` deploys but fails with that error when it is called. Oracle's page is right that `N/http` and `N/https` load, and the SAFE guide is wrong; its advice to route HTTP calls through a Suitelet instead rests on that. `noUnsupportedModuleInCustomTool`, or `noWrongScriptTypeModules` in some shapes that were not tested (such as a list held in a variable), reports `N/llm` and `N/sftp` in a custom tool, and neither reports the other two. Not tested: sending a request (that requests are limited to permitted URLs is Oracle's claim), any other module, and a module loaded with `require()` inside a tool.

### C-054

- **Status:** verified
- **Contradiction:** Does `N/https` accept an `http://` URL? Oracle's module page says it "does not allow the HTTP protocol", and its `https.get` and `https.request` pages describe `options.url` as "The HTTPS URL being requested". The OWASP skill's bad sample is an `https.post` to an `http://` URL marked "data sent in cleartext", which implies the request is sent, and Oracle's `https.post` page describes `options.url` as "The HTTP URL being 'posted' to". The `SSS_INVALID_URL` message, "The URL must be a fully qualified HTTP/HTTPS URL.", is the same on the `get`, `post` and `request` pages, so it is weak evidence.
- **Sources:** [Oracle, N/https](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4418229131.html), [https.get](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4567631366.html) and [https.request](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4567630582.html) vs [OWASP skill, Data in Transit](../../.agents/skills/netsuite-owasp-secure-coding/references/06-cryptography-data-protection.md#L365) and [Oracle, https.post](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4567628658.html)
- **Results or issue:** [https-plain-http-url](results/https-plain-http-url.md), #323, #347
- **Decision:** It refuses one. Verified in a RESTlet at 2026.2: `https.get`, `https.post` and `https.request` throw `SSS_INVALID_URL` ("The URL must be a fully qualified HTTPS URL."), while `http.get` of `N/http` reached the same URL. The module page is right, and the request in the OWASP skill's bad sample would not be sent; its advice ("All external communications must use HTTPS", and [its checklist](../../.agents/skills/netsuite-owasp-secure-coding/SKILL.md#L2623)) stands, as does the [SAFE guide](../../.agents/skills/netsuite-sdf-safe-guide/references/05-security-privacy.md#L526)'s "HTTPS only". `noPlainHttpUrl` and its message, "N/https does not allow http:// URLs.", do not change. Not tested: `https.put`, `https.delete`, the `.promise` forms and client scripts.

### C-055

- **Status:** verified
- **Contradiction:** Does a client-only module cause an error in a server script? Oracle's module table marks `N/currentRecord` and `N/ui/dialog` "Client scripts" and says that including a module in a script type that does not support it means "an execution error will occur", which may be any error "that indicates the method in the module could not be executed"; both modules load in server scripts, and their methods, called with valid options, did not fail.
- **Sources:** [Oracle, SuiteScript 2.1 Modules](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/chapter_4220488571.html) vs the verified behavior
- **Results or issue:** [server-promise-members](results/server-promise-members.md), [server-promise-members-suitelet](results/server-promise-members-suitelet.md), [server-promise-members-scheduled](results/server-promise-members-scheduled.md), [server-promise-members-mapreduce](results/server-promise-members-mapreduce.md), [server-promises-other-modules](results/server-promises-other-modules.md), [server-dialog-calls](results/server-dialog-calls.md), [define-list-wrong-script-type](results/define-list-wrong-script-type.md), #323, #347
- **Decision:** Verified at 2026.2 for loading with `require` inside a RESTlet, a Suitelet, a Scheduled and a Map/Reduce script (`getInputData`): both modules load, and in a RESTlet `currentRecord.get()` returns `undefined` without an error, and the methods of `N/ui/dialog` show nothing and return at once, not a Promise (`alert` `null`, `confirm` `true`, `create` the value of its one button). As a `define` dependency of a 2.1 Suitelet both load too: `currentRecord.get()` returns `undefined` and `dialog.alert()` returns `null`. NetSuite also creates a 2.1 RESTlet and a 2.1 scheduled script that list `N/ui/dialog`, which were not run. Not tested: `N/currentRecord` as a `define` dependency in another script type, and the other server script types. `N/portlet` did not load (`MODULE_DOES_NOT_EXIST`) in this account, which does not show why. `noWrongScriptTypeModules` still reports all three. For `N/ui/dialog` its level `error` fits, since the code silently does the wrong thing; whether the severity and message should change for the others is the maintainer's decision.

### C-056

- **Status:** verified
- **Contradiction:** Is `params` of `url.format` required? The type definitions declare it so and Oracle's page marks `options.params` "required"; the call works without it.
- **Sources:** [type definitions (`N/url`)](https://github.com/headintheclouddev/typings-suitescript-2.1/blob/60d2b652fe1ca712d1e58b638285d54324ee5cf1/N/url.d.ts#L3-L6) and [Oracle, url.format](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4358672703.html) vs the verified behavior
- **Results or issue:** [require-options-missing](results/require-options-missing.md), #323, #362
- **Decision:** Verified in a RESTlet at 2026.2: `url.format({ domain: "https://example.com" })` returns `https://example.com?`, and without `domain` it throws a TypeError. A requirement gap in `scripts/typings-gaps.ts` makes `params` optional in the generated data, so `requireOptions` reports only a missing `domain`. Reported to the type definitions project: [headintheclouddev/typings-suitescript-2.1#496](https://github.com/headintheclouddev/typings-suitescript-2.1/issues/496).

### C-057

- **Status:** verified
- **Contradiction:** Can a lookup on a transaction read `promocode`? Oracle's records reference lists it among the search columns of `transaction`; `search.lookupFields` refused it.
- **Sources:** [records reference](../../.agents/skills/netsuite-suitescript-records-reference/SKILL.md) (`references/records.json`, `transaction`, `searchColumns`) vs the verified behavior
- **Results or issue:** [lookup-fields-transaction-types](results/lookup-fields-transaction-types.md), #363, #347 (whether a feature that is off explains the refusal)
- **Decision:** Verified in a RESTlet at 2026.2: refused with `SSS_INVALID_SRCH_COL` on all eleven transaction types tried. Perhaps a feature the column depends on is off in that account, which was not checked, so this does not show that the reference is wrong in every account. `noRecordLoadForLookup` does not report a load that reads `promocode` on a transaction: where the column is refused its advice would break the script, and where it is accepted only a hint is lost.

### C-058

- **Status:** verified
- **Contradiction:** Do `URL` and `URLSearchParams` exist in a server script? The OWASP skill's server samples marked GOOD call `new URL(...)` and `new URLSearchParams(...)`; the SAFE guide says `URLSearchParams` and other browser Web APIs are not available in server-side SuiteScript.
- **Sources:** OWASP skill, [`SKILL.md`](../../.agents/skills/netsuite-owasp-secure-coding/SKILL.md#L2013) and [authentication reference](../../.agents/skills/netsuite-owasp-secure-coding/references/02-authentication-session.md#L378) vs [SAFE guide, pitfall 52](../../.agents/skills/netsuite-sdf-safe-guide/SKILL.md#L1741)
- **Results or issue:** [url-constructors](results/url-constructors.md), [url-constructors-suitelet](results/url-constructors-suitelet.md), [url-host-regex](results/url-host-regex.md), [url-host-regex-suitelet](results/url-host-regex-suitelet.md)
- **Decision:** Neither exists. Verified in a RESTlet and a Suitelet at 2026.2: both constructors throw a `ReferenceError`, so the SAFE guide is right and the samples fail. A strict regular expression for the host and `encodeURIComponent` gave the same results as in Node in both script types. `noUnavailableServerGlobals` already reports both names. The other server script types were not tested.

### C-059

- **Status:** verified
- **Contradiction:** What does `getPermission` take as `name`? The OWASP skill's access control sample (Example 8) passes a record type from the request; the SAFE guide's sample passes a permission key, `TRAN_JOURNALAPPRV`.
- **Sources:** [OWASP skill, access control](../../.agents/skills/netsuite-owasp-secure-coding/references/04-access-control.md#L578) vs [SAFE guide, N/cache sample](../../.agents/skills/netsuite-sdf-safe-guide/references/appendices/appendix-ncache-sample.md#L55)
- **Results or issue:** [get-permission-record-type](results/get-permission-record-type.md)
- **Decision:** A permission key. Verified in a RESTlet at 2026.2 under a role that holds Customers at `VIEW`: `customer` gave `NONE` without an error, as a made-up name does, and `LIST_CUSTJOB` gave `VIEW`, in lower case too. So for `customer` the OWASP sample's check always refuses. No other record type of a permission the role holds was tested. No rule reads `name`.

### C-060

- **Status:** verified
- **Contradiction:** How does a script deployment's XML name the roles of its audience? The OWASP skill uses `<roles><role>customrole_x</role></roles>`; the SAFE guide uses `<audslctrole>`, with a bracketed reference in one sample and with two elements and no brackets in another.
- **Sources:** [OWASP skill](../../.agents/skills/netsuite-owasp-secure-coding/SKILL.md#L1187) vs [SAFE guide, Suitelet sample](../../.agents/skills/netsuite-sdf-safe-guide/SKILL.md#L640) vs [SAFE guide, external roles](../../.agents/skills/netsuite-sdf-safe-guide/references/05-security-privacy.md#L77)
- **Results or issue:** [sdf-role-and-deployment-xml](results/sdf-role-and-deployment-xml.md)
- **Decision:** One `<audslctrole>` with bracketed references joined by `|`. Verified with `project:validate` of SuiteCloud CLI 4.1.1 on a Suitelet deployment at 2026.2: `<roles>` is an error, with or without brackets, and so are a second `<audslctrole>` ("is a duplicate") and an id without brackets. Nothing was deployed, so what NetSuite stores was not read. No rule reads SDF XML.

### C-061

- **Status:** verified
- **Contradiction:** Is `type` required for an `N/query` column with a `formula`? The type definitions make it optional, "in case it is not determined correctly from the formula"; the parameter table of Oracle's `createColumn` page says "required if options.formula is used", while the same page's text calls it "the optional parameter options.type". Oracle's formulas page says both "you must also use the type parameter" and that it "might be required if the return type cannot be determined automatically".
- **Sources:** [type definitions](https://github.com/headintheclouddev/typings-suitescript-2.1/blob/60d2b652fe1ca712d1e58b638285d54324ee5cf1/N/query.d.ts#L155-L158) vs [Oracle, Query.createColumn](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_1510780373.html) and [Formulas in the N/query Module](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_1536750827.html)
- **Results or issue:** [query-column-field-and-formula](results/query-column-field-and-formula.md), [query-condition-sort-formula-type](results/query-condition-sort-formula-type.md), #323, #364, #426
- **Decision:** Required for every formula tested. Verified in a RESTlet at 2026.2: without a `type`, a constant string throws `INVALID_FORMULA_TYPE` in `Query.createColumn`, `Component.createColumn` and the `columns` of `query.create`, and so do a constant number, a field and two functions in `Query.createColumn`. For those four in the other two ways it is unverified, inferred from the same pages. `requireQueryOptions` reports all three ways and stays `error`. Conditions are C-062.

### C-062

- **Status:** verified
- **Contradiction:** Is `type` required for an `N/query` condition with a `formula`? The type definitions say "Required if options.formula is used" in one overload and make it optional in the formula-only one, "in case it is not determined correctly from the formula"; the parameter table of Oracle's `createCondition` page says "required if options.formula is used", while the same page's text calls it "the optional parameter options.type".
- **Sources:** type definitions, [one overload](https://github.com/headintheclouddev/typings-suitescript-2.1/blob/60d2b652fe1ca712d1e58b638285d54324ee5cf1/N/query.d.ts#L72-L76) vs [the other](https://github.com/headintheclouddev/typings-suitescript-2.1/blob/60d2b652fe1ca712d1e58b638285d54324ee5cf1/N/query.d.ts#L92-L93); [Oracle, Query.createCondition](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_1510780329.html)
- **Results or issue:** [query-condition-sort-formula-type](results/query-condition-sort-formula-type.md), #426 (found in #364)
- **Decision:** Required for every formula tested, so Oracle's table is right. Verified in a RESTlet at 2026.2 with two constants, a field, two functions and a comparison: without a `type` each throws `INVALID_FORMULA_TYPE` in `Query.createCondition`, `Component.createCondition` and the `condition` of `query.create`. `requireQueryOptions` reports the two calls and stays `error`; it does not read the `condition` of `query.create`. For a column the same omission throws (C-061).

### C-063

- **Status:** verified
- **Contradiction:** Is `operator` required for an `N/query` condition with a `formula`? The type definitions have an overload with a `formula` and no `operator`; the parameter table of Oracle's `createCondition` page says `options.operator` is "required".
- **Sources:** [type definitions](https://github.com/headintheclouddev/typings-suitescript-2.1/blob/60d2b652fe1ca712d1e58b638285d54324ee5cf1/N/query.d.ts#L88-L97) vs [Oracle, Query.createCondition](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_1510780329.html)
- **Results or issue:** [query-condition-sort-formula-type](results/query-condition-sort-formula-type.md), #426
- **Decision:** Required, so Oracle is right. Verified in a RESTlet at 2026.2 with six formulas: without an `operator` each throws `SSS_MISSING_REQD_ARGUMENT`, with and without a `type`, in `Query.createCondition`, `Component.createCondition` and the `condition` of `query.create`. `requireQueryOptions` followed the type definitions and asks for an `operator` only when there is no `formula`. So it misses this case, but what it reports is right, and it did not change here.

### C-064

- **Status:** verified
- **Contradiction:** Is `body` required for `https.post` and `https.put`? The type definitions declare it so and Oracle's pages mark `options.body` "required", and both give `SSS_MISSING_REQD_ARGUMENT` when it is missing; a call without it does not throw that error.
- **Sources:** type definitions, [the options](https://github.com/headintheclouddev/typings-suitescript-2.1/blob/60d2b652fe1ca712d1e58b638285d54324ee5cf1/N/http.d.ts#L105-L110) and the error ([post](https://github.com/headintheclouddev/typings-suitescript-2.1/blob/60d2b652fe1ca712d1e58b638285d54324ee5cf1/N/http.d.ts#L416), [put](https://github.com/headintheclouddev/typings-suitescript-2.1/blob/60d2b652fe1ca712d1e58b638285d54324ee5cf1/N/http.d.ts#L427)), and Oracle ([https.post](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4567628658.html), [https.put](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4567627984.html)) vs the verified behavior
- **Results or issue:** [https-post-put-no-body](results/https-post-put-no-body.md), [https-post-no-body](results/https-post-no-body.md) (a host that does not resolve), #347
- **Decision:** Not for the call to be made. Verified in a RESTlet at 2026.2 with a host that can be reached: `https.post`, `https.put` and their `.promise` forms return the host's status without a `body`, 405 as with one, while each throws `SSS_MISSING_REQD_ARGUMENT` without a `url`. In a 2.1 Suitelet and a 2.1 client script, with a host that does not resolve, `https.post` and `https.post.promise` fail on the host with and without a `body`. Not tested: a host that accepts the method, what is sent as the body, and other script types. `requireOptions` still follows both sources and reports a missing `body`, a false report as far as the call goes. The maintainer decided on 2026-12-27 to fix this in 3.0.

### C-065

- **Status:** verified
- **Contradiction:** Can a client script use `N/error`? Oracle's module table marks it "Server scripts" and says that including a module in a script type that does not support it means "an execution error will occur"; it loads and works in a client script.
- **Sources:** [Oracle, SuiteScript 2.1 Modules](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/chapter_4220488571.html) vs the verified behavior
- **Results or issue:** [define-list-wrong-script-type](results/define-list-wrong-script-type.md)
- **Decision:** Yes, in the versions tested. Verified at 2026.2 in a 2.1 and a 2.x client script that list `N/error` in `define`: both were created, and in `pageInit` `error.create()` returned an error with the given name and message. Not tested: 2.0. `noWrongScriptTypeModules` still reports the module there, a false report; whether to take it out of the server-only list is the maintainer's decision.

### C-066

- **Status:** verified
- **Contradiction:** Are these 18 options required? The type definitions declare each one so; a call without it is accepted. `iv` of `crypto.createDecipher`; `message` and `name` of `error.create`; `formatType` of `getPhoneNumberFormatter`, `defaultCountry` of `getPhoneNumberParser` and `locale` of `spellOut` (`N/format/i18n`); `name` of `search.createColumn`; `pageSize` of `dataset.listPaged` and `workbook.listPaged`; and in `N/workbook`, `label` of `createDataMeasure`, `dimension` of `createDimensionSelector`, `axes` and `root` of `createLegend`, `sortBys` of `createLimitingFilter`, `children` of `createSection`, `selector` of `createSortByMeasure`, `datasetColumnId` and `sort` of `createTableColumn`. Oracle's pages mark 14 of them "required", and `defaultCountry`, `label` and the `sort` of `createTableColumn` "optional"; its `createTableColumn` page does not list `datasetColumnId`.
- **Sources:** type definitions ([`N/crypto`](https://github.com/headintheclouddev/typings-suitescript-2.1/blob/60d2b652fe1ca712d1e58b638285d54324ee5cf1/N/crypto.d.ts#L127-L136), [`N/error`](https://github.com/headintheclouddev/typings-suitescript-2.1/blob/60d2b652fe1ca712d1e58b638285d54324ee5cf1/N/error.d.ts#L7-L14), [`N/format/i18n`](https://github.com/headintheclouddev/typings-suitescript-2.1/blob/60d2b652fe1ca712d1e58b638285d54324ee5cf1/N/format/i18n.d.ts#L111-L143), [`N/search`](https://github.com/headintheclouddev/typings-suitescript-2.1/blob/60d2b652fe1ca712d1e58b638285d54324ee5cf1/N/search.d.ts#L402-L403), [`N/dataset`](https://github.com/headintheclouddev/typings-suitescript-2.1/blob/60d2b652fe1ca712d1e58b638285d54324ee5cf1/N/dataset.d.ts#L243-L248), [`N/workbook`](https://github.com/headintheclouddev/typings-suitescript-2.1/blob/60d2b652fe1ca712d1e58b638285d54324ee5cf1/N/workbook.d.ts#L687-L859) and [its `listPaged`](https://github.com/headintheclouddev/typings-suitescript-2.1/blob/60d2b652fe1ca712d1e58b638285d54324ee5cf1/N/workbook.d.ts#L912-L917)) and Oracle's method pages, each linked on the results pages, vs the verified behavior
- **Results or issue:** [require-options-missing-more](results/require-options-missing-more.md), [require-options-missing-workbook](results/require-options-missing-workbook.md), [crypto-decipher-without-iv](results/crypto-decipher-without-iv.md) (`iv`), [accepted-without-option-used-later](results/accepted-without-option-used-later.md) (five others), #347
- **Decision:** None is needed for the call to return, with one exception: `createColumn` with `summary` and without `name` throws `SSS_MISSING_REQD_ARGUMENT`. Verified at 2026.2, with each option left out alone. Three are needed later, so those reports are right: a decipher made without `iv` throws at `final`, a search with a column without `name` throws when it runs, and so does a pivot with a limiting filter without `sortBys`. Without `children` of `createSection`, `selector` of `createSortByMeasure` or `dimension` of `createDimensionSelector` a pivot runs; without `children` the axis has only its total. Whether the object the call returns works later was not tested for the others. `requireOptions` still follows the type definitions and reports all 18; whether they become requirement gaps in `scripts/typings-gaps.ts`, as in C-056, is the maintainer's decision.

### C-067

- **Status:** verified
- **Contradiction:** Which options do `workbook.createConditionalFilter` and `workbook.createDuration` need? The type definitions and Oracle's pages give `filteredNodesSelector`, `measure`, `otherAxisSelector`, `predicate` and `row` for the first, and `start` and `end` for the second; with all of them, NetSuite asks for an option neither source has.
- **Sources:** type definitions ([`CreateConditionalFilter`](https://github.com/headintheclouddev/typings-suitescript-2.1/blob/60d2b652fe1ca712d1e58b638285d54324ee5cf1/N/workbook.d.ts#L654-L660), [`CreateDuration`](https://github.com/headintheclouddev/typings-suitescript-2.1/blob/60d2b652fe1ca712d1e58b638285d54324ee5cf1/N/workbook.d.ts#L884-L889)) and Oracle ([workbook.createConditionalFilter](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_159050988221.html), [workbook.createDuration](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_0508035928.html)) vs the verified behavior
- **Results or issue:** [require-options-missing-workbook](results/require-options-missing-workbook.md), [workbook-table-column-options](results/workbook-table-column-options.md) (a `createConditionalFilter` that works), [accepted-without-option-used-later](results/accepted-without-option-used-later.md) (a `createDuration` that works), #347
- **Decision:** The documented options are not enough. Verified in a RESTlet at 2026.2: with all of them, `createConditionalFilter` throws `SSS_MISSING_REQD_ARGUMENT` for `options.rowSelector`, and `createDuration` for `options.amount`. `createConditionalFilter` is accepted with `rowSelector`, `columnSelector`, `measure`, `predicate` and `row: true`, without the documented `filteredNodesSelector` and `otherAxisSelector`; whether `columnSelector` is needed was not tested. `createDuration` is accepted with `amount` and `units`, and `start` and `end` do not replace them. Both rules follow the type definitions and did not change: on that accepted call `requireOptions` asks for `filteredNodesSelector` and `otherAxisSelector`, and `noUnknownOptions` reports `rowSelector` and `columnSelector`, all false reports. `noUnknownOptions` reports `amount` and `units` too. Whether the rules change is the maintainer's decision.

### C-068

- **Status:** verified
- **Contradiction:** Can `getCurrencyFormatter` of `N/format/i18n` be called with `locale` and no `currency`? The type definitions require `currency` and have no `locale`; Oracle's page says each is required only if the other is not specified, and never both.
- **Sources:** [type definitions](https://github.com/headintheclouddev/typings-suitescript-2.1/blob/60d2b652fe1ca712d1e58b638285d54324ee5cf1/N/format/i18n.d.ts#L120-L123) vs [Oracle, format.getCurrencyFormatter](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_1558023369.html)
- **Results or issue:** [currency-formatter-locale](results/currency-formatter-locale.md), [require-options-missing-more](results/require-options-missing-more.md) (neither option given), #347
- **Decision:** Yes, so Oracle is right about which options a call needs; its table of errors is C-074. Verified in a RESTlet at 2026.2: with `locale` alone (`en_US`, `it_IT`, `IT_IT`) the formatter works and follows the locale; both together throw `MUTUALLY_EXCLUSIVE_ARGUMENTS`, and neither throws `NEITHER_ARGUMENT_DEFINED`. Client scripts were not tested. Both rules still follow the type definitions, so a call with `locale` alone gets two false reports: `requireOptions` asks for `currency`, and `noUnknownOptions` reports `locale`. The maintainer decided on 2026-12-27 to fix this in 3.0.

### C-069

- **Status:** verified
- **Contradiction:** Does each collection given to `translation.load` need `keys`? The type definitions make it optional; Oracle's page marks `options.collections.keys` "required".
- **Sources:** [type definitions](https://github.com/headintheclouddev/typings-suitescript-2.1/blob/60d2b652fe1ca712d1e58b638285d54324ee5cf1/N/translation.d.ts#L110-L114) vs [Oracle, translation.load](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_1541708603.html)
- **Results or issue:** [require-options-missing-more](results/require-options-missing-more.md) (the control of `translation.load`), #347
- **Decision:** Yes, so Oracle is right. Verified in a RESTlet at 2026.2 with one collection that has an `alias` and a `collection`, whose script id is made up: without `keys` it throws `SSS_MISSING_REQD_ARGUMENT` for `collections.keys`. A call with `keys` was not run. `requireOptions` does not read the objects inside `collections`, so it does not report this, and it did not change.

### C-070

- **Status:** verified
- **Contradiction:** Is `conditionalFormats` required for `workbook.createTableColumn`? Oracle's page marks it "required"; the type definitions do not have it.
- **Sources:** [Oracle, workbook.createTableColumn](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_159051899414.html) vs [type definitions](https://github.com/headintheclouddev/typings-suitescript-2.1/blob/60d2b652fe1ca712d1e58b638285d54324ee5cf1/N/workbook.d.ts#L850-L859)
- **Results or issue:** [require-options-missing-workbook](results/require-options-missing-workbook.md) (the control of `createTableColumn`), [workbook-table-column-options](results/workbook-table-column-options.md), #347
- **Decision:** Not for the call to return. Verified in a RESTlet at 2026.2: without `conditionalFormats` the call is accepted, with and without `sort`, and without either the column has an empty array there. Whether the column works later was not tested. `requireOptions` does not ask for it, which fits. That the function takes the option is C-071.

### C-071

- **Status:** verified
- **Contradiction:** Does `workbook.createTableColumn` take `conditionalFormats` and `condition`? Oracle's page lists both; the type definitions have neither.
- **Sources:** [Oracle, workbook.createTableColumn](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_159051899414.html) vs [type definitions](https://github.com/headintheclouddev/typings-suitescript-2.1/blob/60d2b652fe1ca712d1e58b638285d54324ee5cf1/N/workbook.d.ts#L850-L859)
- **Results or issue:** [workbook-table-column-options](results/workbook-table-column-options.md), #347
- **Decision:** Yes, so Oracle is right that it takes both. Verified in a RESTlet at 2026.2: the function reads both, refuses a value of the wrong type with `SSS_INVALID_TYPE_ARG`, and puts both on the column, while an invented option is never read. `conditionalFormats` is an array of formats; the type of `condition` is C-073. Whether either is applied when a table runs was not tested. `noUnknownOptions` still follows the type definitions and reports both, false reports. The maintainer decided on 2026-12-27 to fix this in 3.0.

### C-072

- **Status:** verified
- **Contradiction:** Can `record.attach` and `record.detach` be called without `attributes`? The type definitions and Oracle's pages make it optional; between two records of a custom record type, NetSuite asks for `attributes.field`.
- **Sources:** type definitions ([`attach`](https://github.com/headintheclouddev/typings-suitescript-2.1/blob/60d2b652fe1ca712d1e58b638285d54324ee5cf1/N/record.d.ts#L25-L32), [`detach`](https://github.com/headintheclouddev/typings-suitescript-2.1/blob/60d2b652fe1ca712d1e58b638285d54324ee5cf1/N/record.d.ts#L71-L78)) and Oracle ([record.attach](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4267284169.html), [record.detach](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4267284360.html)) vs the verified behavior
- **Results or issue:** [require-options-missing-writing](results/require-options-missing-writing.md) (the controls of both functions), #347
- **Decision:** Not between two records of the scratch custom record type. Verified in a RESTlet at 2026.2, with ids that do not exist: without `attributes` both throw `SSS_MISSING_REQD_ARGUMENT` for `attributes.field`. No other record type was tried, and no call gave `attributes`. `requireOptions` does not ask for `attributes`, and it did not change.

### C-073

- **Status:** verified
- **Contradiction:** What is the `condition` of `workbook.createTableColumn`? Oracle's page gives its type as `workbook.ConditionalFilter`; NetSuite refuses one and takes the object that `workbook.createTableColumnCondition` makes.
- **Sources:** [Oracle, workbook.createTableColumn](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_159051899414.html) vs the verified behavior; for the name of that object, `TableColumnCondition`: [Oracle, N/workbook](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/article_159006350818.html) and type definitions ([the interface](https://github.com/headintheclouddev/typings-suitescript-2.1/blob/60d2b652fe1ca712d1e58b638285d54324ee5cf1/N/workbook.d.ts#L522-L531), [the function](https://github.com/headintheclouddev/typings-suitescript-2.1/blob/60d2b652fe1ca712d1e58b638285d54324ee5cf1/N/workbook.d.ts#L1320)) vs [Oracle, workbook.createTableColumnCondition](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_0519035345.html), which gives the return type as `workbook.TableColumnFilter`
- **Results or issue:** [workbook-table-column-options](results/workbook-table-column-options.md), #347
- **Decision:** An object made with `workbook.createTableColumnCondition`. Verified in a RESTlet at 2026.2: with it the call is accepted, and a `ConditionalFilter` throws `SSS_INVALID_TYPE_ARG` for `condition`. The run does not show the object's type; we call it a `TableColumnCondition`, as Oracle's module page and the type definitions do. The type definitions do not have the option (C-071). No rule checks its type.

### C-074

- **Status:** verified
- **Contradiction:** What does `getCurrencyFormatter` of `N/format/i18n` throw without a `currency`, and for one that does not exist? The table of errors on Oracle's page gives `SSS_MISSING_REQD_ARGUMENT` ("Currency parameter is missing") and `SSS_INVALID_CURRENCY`; NetSuite throws neither. For a missing `currency` the page also contradicts itself: it requires one only without a `locale`, and gives `NEITHER_ARGUMENT_DEFINED` when both are missing.
- **Sources:** [Oracle, format.getCurrencyFormatter](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_1558023369.html) vs the verified behavior
- **Results or issue:** [currency-formatter-locale](results/currency-formatter-locale.md), #347
- **Decision:** Verified in a RESTlet at 2026.2: without a `currency` the call works with a `locale` and throws `NEITHER_ARGUMENT_DEFINED` without one, and a made-up currency throws `SSS_INVALID_CURRENCY_ID`. When `INVALID_LOCALE` and `SSS_INVALID_TYPE_ARG`, which the table lists too, are thrown was not tested. No rule reads which error this function throws.
