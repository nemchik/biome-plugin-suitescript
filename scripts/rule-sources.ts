// The data behind the README rules table: every rule's description, sources and
// opt-in reason. `scripts/rules-table.ts` turns it into the table. When you add a
// rule, add it here (the build and the README test fail if one is missing).

/** 1 Oracle agent skills, 2 type definitions, 3 Oracle documentation, 4 SuiteScript-specific rules, 5 generic JavaScript rules. */
export type Tier = 1 | 2 | 3 | 4 | 5;

export interface Source {
  tier: Tier;
  /** Link text, for example `Oracle help: N/https` or `` btonasse `no-amd-name` ``. */
  label: string;
  url: string;
  /** Set for rules ported from an ESLint plugin; `scripts/migration-table.ts` reads it. */
  eslint?: { plugin: EslintPlugin; rule: string };
}

export type EslintPlugin =
  | "eslint-plugin-suitescript (acdvs)"
  | "eslint-plugin-suitescript (btonasse)"
  | "eslint-plugin-amd";

export interface RuleInfo {
  description: string;
  sources: Source[];
  /** Why the rule is in no preset (set only for opt-in rules). */
  optIn?: string;
}

const ACDVS =
  "https://github.com/acdvs/eslint-plugin-suitescript/blob/master/lib/rules/";
const BTONASSE =
  "https://github.com/btonasse/eslint-plugin-suitescript/blob/master/lib/rules/";
const AMD = "https://github.com/acdvs/eslint-plugin-amd/blob/main/lib/rules/";
const SKILLS =
  "https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/";
const HELP = "https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/";
/** The type definitions repository at the commit #224 compared against (its master then), so every link is a permalink. */
const TYPINGS_REPO =
  "https://github.com/headintheclouddev/typings-suitescript-2.1";
const TYPINGS_SHA = "47f906986ddf44e251ca91c10fdddeb88bb54a57";
const TYPINGS_COMMIT = `${TYPINGS_REPO}/blob/${TYPINGS_SHA}/`;
const TYPINGS = `${TYPINGS_COMMIT}N/`;
export const BIOME = "https://biomejs.dev/linter/rules/";
/** Where the generated page for each rule lives (absolute: the README is published to npm, docs/ is not). */
export const RULE_PAGES =
  "https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/rules/";
export const ADR =
  "https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/adr/";
/** The results pages in docs/verification/results: runtime evidence a rule's behavior claims rest on. */
export const VERIFICATION =
  "https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/";
/** A rule's own opinion, with nothing stronger behind it: Tier 4 in docs/rule-priority.md. */
const opinion = (label: string): Source => ({
  label,
  tier: 4,
  url: "https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/rule-priority.md#source-tiers",
});

const acdvs = (name: string): Source => ({
  eslint: { plugin: "eslint-plugin-suitescript (acdvs)", rule: name },
  label: `acdvs \`${name}\``,
  tier: 4,
  url: `${ACDVS}${name}.ts`,
});
const btonasse = (name: string): Source => ({
  eslint: { plugin: "eslint-plugin-suitescript (btonasse)", rule: name },
  label: `btonasse \`${name}\``,
  tier: 4,
  url: `${BTONASSE}${name}.js`,
});
const amd = (name: string): Source => ({
  eslint: { plugin: "eslint-plugin-amd", rule: name },
  label: `amd \`${name}\``,
  tier: 4,
  url: `${AMD}${name}.ts`,
});
const help = (label: string, page: string): Source => ({
  label: `Oracle help: ${label}`,
  tier: 3,
  url: `${HELP}${page}.html`,
});
const typings = (module: string): Source => ({
  label: `headintheclouddev \`N/${module}\``,
  tier: 2,
  url: `${TYPINGS}${module}.d.ts`,
});
const skill = (label: string, name: string, path = "SKILL.md"): Source => ({
  label,
  tier: 1,
  url: `${SKILLS}${name}/${path}`,
});
/** The type definitions repository's verifications, at the commit they were compared at (#224). */
const TYPINGS_RESULTS = `${TYPINGS_COMMIT}verification/results/`;
/** A results page in the type definitions repository: runtime evidence behind a typing. */
const typingsResult = (page: string): Source => ({
  label: `headintheclouddev verification \`${page}\``,
  tier: 2,
  url: `${TYPINGS_RESULTS}${page}.md`,
});
/** The whole N/ directory, for rules generated from every module's declarations. */
const typingsDirectory = (): Source => ({
  label: "headintheclouddev `N/*`",
  tier: 2,
  url: `${TYPINGS_REPO}/tree/${TYPINGS_SHA}/N`,
});
const owasp = (label = "OWASP skill", path = "SKILL.md") =>
  skill(label, "netsuite-owasp-secure-coding", path);
const safe = (label = "SAFE guide", path = "SKILL.md") =>
  skill(label, "netsuite-sdf-safe-guide", path);
const upgrade = (label = "upgrade skill", path = "SKILL.md") =>
  skill(label, "netsuite-suitescript-upgrade", path);
const learning = () => skill("learning skill", "netsuite-suitescript-learning");

export const RULES: Record<string, RuleInfo> = {
  entryPoints: {
    description:
      "Returned entry points must belong to the declared `@NScriptType` (or, without one, to a single inferred type), include its required ones and not use a 1.0 name (`recalc`, never called: verified)",
    sources: [
      upgrade("upgrade skill", "references/script-type-changes.md"),
      help("entry point validation", "chapter_4527904430"),
      help("validation errors", "section_4503568059"),
      acdvs("entry-points"),
      btonasse("entry-points"),
    ],
  },
  logRequireDetails: {
    description:
      "...needs `details` (Oracle marks it optional, so this house style is in `all` only)",
    sources: [acdvs("log-args"), btonasse("log-args")],
  },
  logRequireTitle: {
    description: "`log.debug/audit/error/emergency({...})` needs `title`",
    sources: [
      help("log.debug", "section_4430385329"),
      acdvs("log-args"),
      btonasse("log-args"),
    ],
  },
  moduleVars: {
    description:
      "Conventional identifier per `N/` module (`N/record` -> `record`)",
    sources: [acdvs("module-vars"), btonasse("module-vars")],
  },
  noAmdName: {
    description: "No module id as the first `define` argument (fixable)",
    sources: [btonasse("no-amd-name"), amd("no-name")],
  },
  noAuthorizationHeaderInInternalRequest: {
    description:
      "No `Authorization` header in `https.requestRestlet`/`requestSuitelet`/`requestSuiteTalkRest`",
    sources: [
      typings("https"),
      help("https.requestRestlet", "section_159139340774"),
    ],
  },
  noBeforeSubmitRecordReload: {
    description:
      "No `record.load`/`submitFields`/`delete` of `context.newRecord.id` inside `beforeSubmit`",
    sources: [help("script architecture", "subsect_0804042112")],
  },
  noBlockedHttpsHeader: {
    description:
      "No header NetSuite discards from an `https.*` request (`Host`, `Content-Length`, ...; verified for `https.requestSuitelet`, `https.get` and `https.request`, `post`, `put`, `delete` and the other methods unverified; `JSESSIONID`, which Oracle lists, passed through)",
    sources: [help("N/https", "section_4418229131")],
  },
  noBlockedResponseHeader: {
    description:
      "No header NetSuite blocks on a Suitelet response (`Location`, `Server`, `Date`, ...)",
    sources: [help("N/https", "section_4418229131")],
  },
  noBrowserGlobals: {
    description:
      "No browser or Node global that does not exist in server scripts (`document`, `window`, `fetch`, `btoa`, `Buffer`, `TextEncoder`, `DOMParser`, `setTimeout` and others, verified), pointing to the `N/` replacement (`N/https`, `N/encode`, `N/xml`, `N/task`) where there is one",
    sources: [safe(), help("FAQ", "chapter_N3917921")],
  },
  noClientLog: {
    description:
      "`log.*` is ignored in client scripts attached to a form (verified); use `console`",
    optIn:
      "it guesses: it cannot tell a form-level deployment, where `log.*` is ignored, from a record-level one, where it works",
    sources: [help("N/log", "section_4574548135")],
  },
  noConflictingClientScriptProps: {
    description:
      "Do not set both `clientScriptFileId` and `clientScriptModulePath` on a form",
    sources: [help("Form.clientScriptModulePath", "section_4625445350")],
  },
  noDeprecatedMember: {
    description:
      "No module member or option the type definitions tag `@deprecated` (`error` for `https.requestSuitelet({ external })`, which throws; the rest unverified)",
    sources: [typingsDirectory()],
  },
  noDynamicRequire: {
    description:
      "`require()` takes string literal module names, not expressions",
    sources: [
      owasp("OWASP skill: quick reference", "quick-reference.md"),
      amd("no-dynamic-require"),
    ],
  },
  noDynamicSuiteQL: {
    description:
      "`runSuiteQL` queries use `?` placeholders, not concatenation or template literals (calls that pass `params`, and text spliced only from same-file `const` strings, are skipped)",
    sources: [owasp()],
  },
  noEmptyEntryPoints: {
    description: "A returned entry point with an empty body",
    sources: [help("script architecture", "subsect_0804042112")],
  },
  noEntryPointPositionalParams: {
    description:
      "No 1.0-style positional parameters on an entry point (`onRequest(request, response)`): it gets one context object, so the rest are `undefined` (verified)",
    sources: [
      upgrade("upgrade skill", "references/conversion-guide.md"),
      upgrade(
        "upgrade skill: script type changes",
        "references/script-type-changes.md",
      ),
    ],
  },
  noErrorInstanceof: {
    description:
      "No `e instanceof Error` on a caught value: NetSuite errors are not instances of `Error` (verified), so check `e.type === 'error.SuiteScriptError'`",
    sources: [
      upgrade(
        "upgrade skill (conversion guide, property mapping)",
        "references/conversion-guide.md",
      ),
      upgrade("upgrade skill (error handling, key changes)"),
      {
        label: `headintheclouddev \`N/error\` (commit ${TYPINGS_SHA.slice(0, 7)})`,
        tier: 2,
        url: `${TYPINGS_COMMIT}N/error.d.ts#L16-L22`,
      },
      {
        label: "headintheclouddev verification: SuiteScriptError shape",
        tier: 2,
        url: `${TYPINGS_RESULTS}error-suitescripterror-shape.md`,
      },
    ],
  },
  noErrorStringify: {
    description:
      "No `JSON.stringify` of an `Error` created with a message (`new Error('x')`): SuiteScript 2.1 drops the non-enumerable `message`",
    sources: [help("Error Object Properties", "subsect_158755291553")],
  },
  noExtraDeps: {
    description:
      "More dependencies than callback parameters (the extra modules load but are unused)",
    sources: [btonasse("no-extra-modules"), amd("no-extra-deps")],
  },
  noExtraParams: {
    description:
      "More callback parameters than dependencies (the extra parameters are always `undefined`)",
    sources: [btonasse("no-extra-modules"), amd("no-extra-params")],
  },
  noFindLineGreaterThanZero: {
    description:
      "No `findSublistLineWithValue()` result compared with `> 0` (it returns 0 for the first line and -1 when not found)",
    sources: [
      upgrade("upgrade skill", "references/conversion-guide.md"),
      help("Record.findSublistLineWithValue", "section_4273157398"),
    ],
  },
  noGlobalShadowing: {
    description:
      "No variable named `log` or `util` other than the N/log, N/util module itself",
    sources: [upgrade()],
  },
  noHardcodedAccountUrls: {
    description:
      "No hard-coded account URL (an account domain, `scriptlet.nl`, `restlet.nl`, `media.nl` or a record page): build it with `N/url`",
    sources: [
      safe("SAFE guide, pitfall 102"),
      owasp(
        "OWASP skill, environment-specific values",
        "references/05-security-misconfiguration.md",
      ),
      upgrade(
        "upgrade skill, `nlapiResolveURL`",
        "references/breaking-changes.md",
      ),
    ],
  },
  noHardcodedAuthPasswords: {
    description:
      "No string literal passed as a password to `auth.changePassword`/`changeEmail`",
    sources: [
      help("security considerations", "chapter_159804448843"),
      help("auth.changePassword", "section_4298157647"),
    ],
  },
  noHardcodedInternalIds: {
    description:
      "No numeric internal id passed to `search.load`, `record.load`, `file.load`, `render.mergeEmail` or `setTemplateById`: use a script parameter or a script id",
    sources: [
      owasp(
        "OWASP skill, environment-specific values",
        "references/05-security-misconfiguration.md",
      ),
      typings("render"),
    ],
  },
  noHardcodedSecrets: {
    description:
      "No string literal assigned to `password`, `secret`, `apiKey`, ...",
    optIn: "it guesses from names, so it can misfire on look-alike names",
    sources: [owasp(), help("security considerations", "chapter_159804448843")],
  },
  noHeaderUnderscores: {
    description: "No underscore in a custom `https.*` header name",
    sources: [help("N/https", "section_4418229131")],
  },
  noInnerHtml: {
    description:
      "No non-static value assigned to `innerHTML`/`outerHTML` or passed to `insertAdjacentHTML`/`document.write` (client scripts)",
    sources: [owasp()],
  },
  noInsecureCookie: {
    description:
      "A literal `Set-Cookie` value has `HttpOnly`, `Secure` and `SameSite`",
    optIn:
      "only a literal or a call's text is checked, so a cookie built elsewhere is missed and a helper call can be reported",
    sources: [owasp()],
  },
  noInsecureHttpsUrl: {
    description:
      "No `http://` URL passed to `https.*` (N/https refuses plain HTTP)",
    sources: [help("N/https", "section_4418229131")],
  },
  noInsecureRandom: {
    description:
      "No `Math.random()` for a token, id or secret (turned into a string, or stored under such a name), and no timestamp (`Date.now()`) made into or stored as a token, nonce or secret; use `N/crypto/random`",
    optIn:
      "it guesses intent from names and string use, and `Math.random()` has legitimate uses (the SAFE guide samples with it)",
    sources: [
      owasp(),
      owasp(
        "OWASP skill: cryptography",
        "references/06-cryptography-data-protection.md",
      ),
      safe("SAFE guide: security", "references/05-security-privacy.md"),
    ],
  },
  noInvalidDefine: {
    description:
      "`define()` has one of the valid AMD shapes (a function or object factory, an optional name and dependency array)",
    sources: [amd("no-invalid-define")],
  },
  noInvalidEnumMember: {
    description:
      "A member of a module enum (`record.Type.CUSTOMR`) is one the type definitions list",
    sources: [typingsDirectory()],
  },
  noInvalidJsonLiteral: {
    description:
      "A literal passed to `JSON.parse` is valid JSON (SuiteScript 2.1 throws on a trailing comma that 2.0 accepted)",
    sources: [help("Invalid JSON Parsing", "subsect_158755281853")],
  },
  noInvalidModules: {
    description:
      "Unknown `N/...` modules, and a runtime load of `N/types`, which exists only in the type definitions (verified: it throws MODULE_DOES_NOT_EXIST)",
    sources: [
      typings("types"),
      acdvs("no-invalid-modules"),
      btonasse("no-invalid-modules"),
    ],
  },
  noLocationHeader: {
    description: "No `Location` header built from a variable; use `N/redirect`",
    optIn:
      "the value may already be validated, and the skill's references still set `Location` after sanitising it",
    sources: [owasp()],
  },
  noLogModule: {
    description:
      "Opt-in style: use the global `log`, not `N/log` (the opposite of `requireLogModule`)",
    optIn: "the opposite style to `requireLogModule`; enable only one",
    sources: [
      help("log object", "section_4387812838"),
      acdvs("no-log-module"),
      btonasse("no-log-module"),
    ],
  },
  noMapReduceSearchResults: {
    description:
      "`getInputData` returns the search object, not `getRange()` results",
    sources: [help("map/reduce best practices", "section_0801064715")],
  },
  noMissingModules: {
    description:
      "A module used (`record.load()`) must be loaded in `define`/`import` (`log` and `util` are globals)",
    sources: [upgrade(), learning()],
  },
  noMixedRecordMode: {
    description:
      "No dynamic-mode line calls (`selectNewLine`, `commitLine`, ...) on a standard-mode record, nor `setSublistValue` on a dynamic-mode one: they are not functions there (verified)",
    sources: [upgrade("upgrade skill", "references/breaking-changes.md")],
  },
  noModernSyntaxInSuiteScript20: {
    description:
      "No ECMAScript 2015+ syntax (arrow functions, `let`, template literals, destructuring, ...) in a file tagged `@NApiVersion` 2.0 or 2.x: NetSuite cannot create a script record from it, and a record already on it fails at run time (`const` is accepted and not reported, C-026); in a library, the entry script that loads it picks the engine, and the code fails under any 2.0 entry script (verified)",
    sources: [
      upgrade(
        "upgrade skill (conversion guide)",
        "references/conversion-guide.md",
      ),
      help(
        "Enabling SuiteScript 2.1 at the Account Level",
        "section_157960966997",
      ),
    ],
  },
  noModuleExtensions: {
    description: "No `.js` in `define` dependency names (fixable)",
    sources: [btonasse("no-module-extensions"), amd("no-module-extensions")],
  },
  noModuleScopeApiCalls: {
    description:
      "No `N/` API call that costs governance units while the `define` callback runs (it fails there: verified for `record.create`, `record.load` and a search's `getRange` in a RESTlet; other calls and script types unverified); call it from an entry point",
    sources: [
      safe(),
      help("SuiteScript 2.1 API Governance", "section_157072844224"),
    ],
  },
  noMultipleDefine: {
    description: "A script calls `define()` only once",
    sources: [
      help("entry point validation", "chapter_4527904430"),
      help("validation errors", "section_4503568059"),
    ],
  },
  noOldApiVersion: {
    description:
      "No `@NApiVersion` 1.0, 2.0 or 2.x: NetSuite removes them in 2028.2; upgrade to 2.1 with Oracle's upgrade skill (a library's tag does not pick its engine, the entry script's does: verified)",
    sources: [
      upgrade(),
      help("Transitioning To SuiteScript 2.1", "article_7161922360"),
      acdvs("api-version"),
      btonasse("api-version"),
    ],
  },
  noOneBasedSublistLoop: {
    description:
      "No sublist loop from 1 to `<=` the line count that passes the counter as `line` (lines are 0-based)",
    sources: [
      upgrade("upgrade skill", "references/breaking-changes.md"),
      help("Record.findSublistLineWithValue", "section_4273157398"),
    ],
  },
  noPositionalOptions: {
    description:
      "No literal passed where a module function takes an options object (`record.load('customer', 1)`); a string to `search.createColumn()` works (verified) and is left to `preferCreateColumnOptions`",
    sources: [typingsDirectory()],
  },
  noPostMessageWildcard: {
    description: "No `'*'` target origin in `postMessage`",
    sources: [owasp()],
  },
  noPublicFileUpload: {
    description: "No `isOnline: true` (public file)",
    optIn: "public assets legitimately set `isOnline`",
    sources: [
      owasp(
        "OWASP skill: file upload",
        "references/07-file-upload-download.md",
      ),
    ],
  },
  noPublicSavedSearch: {
    description:
      "No saved search made public from a script (`isPublic: true` in `search.create`, or `x.isPublic = true`)",
    optIn:
      "the guide allows a public search once the business approves it, which the code cannot show",
    sources: [safe()],
  },
  noQueryColumnFieldAndFormula: {
    description: "A query column cannot set both `fieldId` and `formula`",
    sources: [
      help("Column.fieldId", "section_1510788976"),
      help("Column.formula", "section_1510789062"),
    ],
  },
  noRecordInLoop: {
    description:
      "No `record.load`, `query.runSuiteQL` or `search.create` inside loops or `forEach`/`each`/`map` callbacks",
    sources: [safe()],
  },
  noRequestDrivenAccess: {
    description:
      "No record, saved search, query or file picked by a `type` or `id` straight from a Suitelet or RESTlet request, or a string built around it (`record.load`, `submitFields`, `delete`, `search.load`, `file.load`, `file.delete` and others), and no `file.create` `folder` or `name` taken from it",
    optIn:
      "it cannot see a check made elsewhere (an ownership test, the caller's role, the deployment's audience)",
    sources: [
      owasp(),
      owasp("OWASP skill: access control", "references/04-access-control.md"),
      owasp(
        "OWASP skill: file handling",
        "references/07-file-upload-download.md",
      ),
      owasp(
        "OWASP skill: API security",
        "references/08-api-restlet-security.md",
      ),
      owasp("OWASP skill: quick reference", "quick-reference.md"),
    ],
  },
  noRequireInsteadOfDefine: {
    description:
      "A script uses `define()`, not a top-level `require([...], cb)`",
    sources: [help("invalid script example", "section_4527901694")],
  },
  noRestletStringReturn: {
    description:
      "No string returned from a RESTlet entry point in a file tagged `@NApiVersion` 2.0 or 2.x: 2.0 JSON-encodes it again for JSON callers, 2.1 does not",
    sources: [
      help(
        "String Differences for RESTlet Post Method",
        "subsect_159526606165",
      ),
    ],
  },
  noSecretKeyGuidAndSecret: {
    description:
      "`https.createSecretKey` and `crypto.createSecretKey` take `guid` or `secret`, not both",
    sources: [
      typings("https"),
      help("https.createSecretKey", "section_4418247967"),
    ],
  },
  noSensitiveBrowserStorage: {
    description:
      "No token- or password-named key in `localStorage`/`sessionStorage.setItem`",
    optIn: "it guesses from the key name",
    sources: [owasp()],
  },
  noSensitiveLog: {
    description:
      "No entry point request headers, whole `https` response or whole response headers in a `log.*` call",
    sources: [
      owasp(),
      owasp("OWASP skill: logging", "references/10-logging-monitoring.md"),
      owasp(
        "OWASP skill: misconfiguration",
        "references/05-security-misconfiguration.md",
      ),
    ],
  },
  noServerConsole: {
    description:
      "`console` is not defined in server scripts, so every `console.*` call throws (verified); use `log.*` (`console` is for client scripts, so Biome's native `noConsole`, which cannot tell them apart, does not fit alongside this rule)",
    sources: [safe("SAFE guide", "quick-reference.md")],
  },
  noServerLocaleDateString: {
    description:
      "No `toLocaleDateString`, `toLocaleTimeString` or `toLocaleString` on a `Date` in a server script without a `timeZone` option: it renders in the server's time zone, not the user's preference; use `N/format`",
    sources: [
      help(
        "Formats for Converting Dates to Local Date Strings",
        "subsect_159526522746",
      ),
      typings("format"),
    ],
  },
  noServerPromiseUnsupported: {
    description:
      "No `<module>.<function>.promise()` in a server script where the server has no such member (`file.load.promise`, `render.xmlToPdf.promise`, `https.createSecretKey.promise`): it throws a TypeError. Which functions have one is the server's own list, not Oracle's, verified for module-level functions in RESTlet, Suitelet, Scheduled and Map/Reduce scripts, identical in all four (other server script types extrapolated (unverified), C-043, and still reported): `N/record`, `N/email`, `N/action`, `N/dataset` and others work, `N/dataStore`'s module-level functions have none; methods of returned objects (a `dataStore` collection's, `Record.save`) are unverified and not reported, nor are modules the list does not cover",
    sources: [
      help("Promises in SuiteScript 2.1 Server Scripts", "subsect_24165317531"),
    ],
  },
  noStackInResponse: {
    description:
      "No `.stack`, or `JSON.stringify(e)` of a caught error (it carries the stack, verified), inside `response.write`/`writeLine` arguments or returned from a RESTlet entry point, and no caught error turned into a string (`String(e)`, a template or `+`: the same JSON, verified) inside `response.write`/`writeLine` arguments; only in files that declare `@NScriptType Suitelet` or `Restlet` (untagged files are not checked)",
    sources: [owasp()],
  },
  noStringCryptoKey: {
    description:
      "No string `key` (a literal, `encode.convert()` or a `+` with a string) for `crypto.createCipher`, `createDecipher` or `createHmac`; use a `SecretKey`",
    sources: [
      owasp(),
      owasp(
        "OWASP skill: cryptography",
        "references/06-cryptography-data-protection.md",
      ),
      typings("crypto"),
    ],
  },
  noSubrecordCommit: {
    description:
      "No `.commit()` or `.cancel()` on a subrecord of a standard-mode record: it has neither, so the call throws (verified; a dynamic-mode subrecord has both)",
    sources: [
      upgrade("upgrade skill", "references/breaking-changes.md"),
      typings("record"),
    ],
  },
  noSuiteQLLimit: {
    description:
      "No `LIMIT` in a literal SuiteQL query, inline or in a same-file `const`: it fails to parse (verified); use `FETCH FIRST n ROWS ONLY` or `ROWNUM`",
    sources: [
      safe(
        "SAFE guide: SuiteQL syntax reminders",
        "references/appendices/appendix-perf-queries.md",
      ),
    ],
  },
  noSuiteQLSelectStar: {
    description:
      "No `SELECT *` in a literal SuiteQL query, inline or in a same-file `const`",
    optIn:
      "the guide itself recommends a `SELECT * ... ROWNUM <= 1` probe, and only literal queries (inline or in a same-file `const`) are seen",
    sources: [
      safe(
        "SAFE guide: performance",
        "references/03-performance-optimization.md",
      ),
    ],
  },
  noSuiteQLSystemNoteJoin: {
    description:
      "No `JOIN SystemNote` in a literal SuiteQL query, inline or in a same-file `const`",
    optIn:
      "a tightly filtered join is fine, and only literal queries (inline or in a same-file `const`) are seen",
    sources: [safe()],
  },
  noSuiteQLTypeInSearch: {
    description:
      "No SuiteQL abbreviation (`PurchOrd`) as the `type` of `search.create`",
    sources: [safe()],
  },
  noSuiteScript1Api: {
    description:
      "No `nlapi*`/`nlobj*` or methods only 1.0 objects have (`getFieldValue`, `runSearch`, `setMandatory`, `e.getCode()`)",
    sources: [
      upgrade(),
      upgrade("upgrade skill object mapping", "references/object-mapping.json"),
    ],
  },
  noSuiteScript21OnlyModule: {
    description:
      "No 2.1-only module (`N/llm`, `N/pgp`, `N/dataStore`, ...; `N/crypto/random` in server scripts) in a file tagged `@NApiVersion` 2.0 or 2.x (verified for all six)",
    sources: [help("SuiteScript 2.1 Modules", "chapter_4220488571")],
  },
  noToSource: {
    description: "No `toSource()`: it throws in SuiteScript 2.1 server scripts",
    sources: [help("The toSource Method", "subsect_159526567170")],
  },
  noUnknownModuleMember: {
    description:
      "Only members the type definitions export are read from an `N/` module (`record.loadRecord` is not one)",
    sources: [typingsDirectory()],
  },
  noUnknownOptions: {
    description:
      "No option the type definitions do not list for a module function (`record.load({ typ: 'x' })`)",
    sources: [typingsDirectory()],
  },
  noUnsafeCsp: {
    description:
      "No Content-Security-Policy that lets any script run (`'unsafe-inline'`, `'unsafe-eval'`, `*` or a bare scheme in `script-src`, or in `default-src` without one; with `'strict-dynamic'` and a nonce or hash, only `'unsafe-eval'`)",
    optIn:
      "the skill's own SuiteCommerce Advanced template needs `'unsafe-eval'`",
    sources: [
      owasp(),
      owasp(
        "OWASP skill: CSP templates",
        "references/appendices/appendix-csp-header-templates.md",
      ),
      owasp(
        "OWASP skill: client-side security",
        "references/09-client-side-security.md",
      ),
      owasp("OWASP skill: XSS", "references/03-xss-output-encoding.md"),
    ],
  },
  noUnsupportedServerWidgetFieldType: {
    description:
      "No `DATETIME` in `addField` and no unsupported type in `List.addColumn`",
    sources: [
      typings("ui/serverWidget"),
      help("serverWidget.FieldType", "section_4332671056"),
    ],
  },
  noUntaggedSuiteScript1: {
    description:
      "No untagged SuiteScript 1.0 file (`nlapi*`/`nlobj*` with no `@NApiVersion`, `define`, `require` or `import`): upgrade to 2.1 with Oracle's upgrade skill",
    sources: [
      upgrade(),
      help("Transitioning To SuiteScript 2.1", "article_7161922360"),
    ],
  },
  noUtilModule: {
    description:
      "Opt-in style: use the global `util`, not `N/util` (the opposite of `requireUtilModule`)",
    optIn: "the opposite style to `requireUtilModule`; enable only one",
    sources: [help("util Object", "section_4387813290")],
  },
  noWeakHash: {
    description:
      "No MD5 or SHA-1 in `crypto.createHash` or `crypto.createHmac` (enum member or string), and no SHA-1 in `certificate.createSigner`: each throws `HASHING_ALGORITHM_IS_NO_LONGER_VALID` (the signer at `sign()`)",
    sources: [owasp()],
  },
  noWeakOriginCheck: {
    description:
      "No `message` listener that reads the event without checking its `origin`, and no `includes`/`indexOf`, unanchored or loose regex check of that `origin`",
    sources: [
      owasp(),
      owasp(
        "OWASP skill: client-side",
        "references/09-client-side-security.md",
      ),
      owasp("OWASP skill: quick reference", "quick-reference.md"),
    ],
  },
  noWildcardCors: {
    description: "No `Access-Control-Allow-Origin: *` response header",
    sources: [owasp()],
  },
  noWrongScriptTypeModules: {
    description:
      "No client-only module (`N/currentRecord`, `N/ui/dialog`) in a server script, a server-only one in a client script, or a module the script type does not support; the declared `@NScriptType` decides the type",
    sources: [help("SuiteScript 2.1 modules", "chapter_4220488571")],
  },
  preferCreateColumnOptions: {
    description:
      "`search.createColumn()` takes an options object (`{ name, join }`), not a field id and join (`createColumn('email', 'salesrep')`); the string form works (verified), but SuiteScript 2.1 uses options objects",
    sources: [upgrade("upgrade skill", "references/breaking-changes.md")],
  },
  preferEntryPointInit: {
    description:
      "Initialize lazily from an entry point instead of calling an ungoverned `N/` API while the `define` callback runs (`runtime.getCurrentScript()`, `search.createColumn()`; they work, but the SAFE guide recommends lazy initialization)",
    sources: [safe()],
  },
  preferLookupFields: {
    description:
      "A `record.load` whose record is only read with `getValue`/`getText` should be `search.lookupFields`",
    sources: [
      safe("SAFE guide, pitfall 47"),
      help("search.lookupFields", "section_4345776651"),
    ],
  },
  preferSubmitFields: {
    description:
      "A `record.load` followed only by body-field `setValue` and `save` should be `record.submitFields`",
    sources: [safe("SAFE guide, governance best practices")],
  },
  preferUserEventTypeEnum: {
    description:
      "Compare a user event's `context.type` with `context.UserEventType` members, not string literals",
    sources: [upgrade(), help("context.UserEventType", "section_4407992596")],
  },
  preferUtilEach: {
    description:
      "Use `util.each` instead of `forEach` on an array literal or `Object.keys/values/entries(o)` (a bare `x.forEach` is skipped: `util.each` does nothing for a `Set` or `Map`)",
    sources: [opinion("house preference")],
  },
  preferUtilExtend: {
    description:
      "Use `util.extend(receiver, contributor)` instead of two-argument `Object.assign` (the same behavior, verified)",
    sources: [opinion("house preference")],
  },
  preferUtilTypeChecks: {
    description:
      "Use `util.isArray`/`isString`/`isNumber`/`isBoolean`/`isFunction`/`isAsyncFunction`/`isDate`/`isRegExp` instead of the native patterns (`Array.isArray`, `typeof`, `instanceof`, `Object.prototype.toString.call`); `typeof` differs only for boxed values",
    sources: [opinion("house preference")],
  },
  requireApiVersion: {
    description:
      "A script (tagged `@NScriptType`, or with entry points) declares `@NApiVersion` with a valid value, and no JSDoc block has a second `@NApiVersion` (SDF and NetSuite use the first, verified; a file with no tag is read as SuiteScript 1.0 and fails at run, and an invalid value is refused on upload and at script record creation, verified)",
    sources: [
      upgrade(),
      help("JSDoc tags", "bridgehead_4387808822"),
      help("validation errors", "section_4503568059"),
      acdvs("api-version"),
      btonasse("api-version"),
    ],
  },
  requireApiVersion21: {
    description:
      "Every file, custom modules included, declares `@NApiVersion 2.1`",
    optIn:
      "Oracle makes `@NApiVersion` optional on custom modules, and under a 2.1 script an untagged or 2.0-tagged module runs as 2.1 (verified; a 2.0 script record ran on Rhino); turn it on to require 2.1 everywhere before 2028.2",
    sources: [help("JSDoc tags", "bridgehead_4387808822")],
  },
  requireArrayOption: {
    description:
      "`email.send` `cc`/`bcc` and `recordView.viewItems` `fields` are arrays, not a single value (it throws)",
    sources: [
      typings("email"),
      typings("commerce/recordView"),
      typingsResult("email-send-recipients"),
      typingsResult("commerce-recordview"),
    ],
  },
  requireClientValidateReturn: {
    description:
      "`saveRecord` and `validate*` return a value (only a body with no `return <value>` is flagged; it blocks the save or the change, verified for `saveRecord` and `validateField`), and none of them is `async` (NetSuite treats the promise as true, verified)",
    sources: [
      {
        label: `headintheclouddev \`N/types\` (commit ${TYPINGS_SHA.slice(0, 7)})`,
        tier: 2,
        url: `${TYPINGS_COMMIT}N/types.d.ts#L151-L160`,
      },
      {
        label: "headintheclouddev verification: async entry points",
        tier: 2,
        url: `${TYPINGS_RESULTS}async-entry-points.md`,
      },
      help("saveRecord", "section_4410693749"),
      help("validateField", "section_4410693152"),
    ],
  },
  requireCustpagePrefix: {
    description:
      "The `id` of a UI object added to an existing page (`context.form.addField`, ...) starts with `custpage`",
    sources: [help("N/ui/serverWidget", "section_4321345532")],
  },
  requireEachReturn: {
    description:
      "A `.run().each` or `.iterator().each` callback, or its `.each.promise` form, returns a value (`true` to continue)",
    sources: [upgrade(), learning(), typingsResult("server-promise-apis")],
  },
  requireLogModule: {
    description:
      "A used `log.*` needs `N/log` loaded (the upgrade skill recommends it; the global needs no loading)",
    sources: [upgrade(), learning()],
  },
  requireOptions: {
    description:
      "Every required option of a module function (`record.load`, `search.create`, `email.send`, ...) is present",
    sources: [typingsDirectory()],
  },
  requireOrderByForPagedSuiteQL: {
    description:
      "A literal `runSuiteQLPaged` query has an `ORDER BY` (Oracle: duplicate or missing results without one; not reproduced in 10 passes)",
    sources: [help("query.runSuiteQLPaged", "section_157960586441")],
  },
  requireQueryOptions: {
    description:
      "Required `createColumn`/`createCondition`/`createSort` options (`fieldId` or `formula`, `type` with `formula`, ...) are present",
    sources: [
      typings("query"),
      help("Query.createColumn", "section_1510780373"),
    ],
  },
  requireScriptType: {
    description:
      "`@NScriptType` has a valid value (any case; NetSuite rejects four of the values Oracle lists for 2.1), appears once in its block (SDF reads the first), and a script whose entry points imply a type declares it (NetSuite refuses the script record without one, verified)",
    sources: [
      upgrade(),
      help("JSDoc tags", "bridgehead_4387808822"),
      help("Anatomy of a Script", "section_1510274310"),
      help("validation errors", "section_4503568059"),
      acdvs("script-type"),
      btonasse("script-type"),
    ],
  },
  requireServerResponseOptions: {
    description:
      "Required `response.setHeader`/`write`/`writeFile`/... options are present",
    sources: [typings("http"), help("ServerResponse", "section_4567652689")],
  },
  requireServerWidgetOptions: {
    description:
      "Required `addField`/`addButton`/`addSublist`/`addColumn`/... options (`id`, `label`, `type`, ...) are present",
    sources: [
      typings("ui/serverWidget"),
      help("N/ui/serverWidget", "section_4321345532"),
    ],
  },
  requireUtilModule: {
    description:
      "A used `util.*` needs `N/util` loaded (the upgrade skill recommends it for `log`; the global needs no loading)",
    sources: [
      upgrade(
        "upgrade skill (conversion guide)",
        "references/conversion-guide.md",
      ),
    ],
  },
};

/** Rules shaped by a Tier 0 decision (an ADR in docs/adr), by rule name. */
export const TIER_ZERO: Record<string, string[]> = {
  logRequireDetails: ["0002-options-are-separate-rules"],
  logRequireTitle: ["0002-options-are-separate-rules"],
  noClientLog: ["0005-guessing-rules-are-in-no-preset"],
  noHardcodedSecrets: ["0005-guessing-rules-are-in-no-preset"],
  noInsecureCookie: ["0005-guessing-rules-are-in-no-preset"],
  noLocationHeader: ["0005-guessing-rules-are-in-no-preset"],
  noLogModule: [
    "0005-guessing-rules-are-in-no-preset",
    "0006-suitescript-globals-have-two-opposite-loading-styles",
  ],
  noMissingModules: [
    "0006-suitescript-globals-have-two-opposite-loading-styles",
  ],
  noModernSyntaxInSuiteScript20: ["0004-assume-suitescript-2-1-only"],
  noOldApiVersion: [
    "0004-assume-suitescript-2-1-only",
    "0013-rule-severity-means-it-breaks-or-it-should-not-be-done",
  ],
  noPublicFileUpload: ["0005-guessing-rules-are-in-no-preset"],
  noRestletStringReturn: ["0004-assume-suitescript-2-1-only"],
  noSensitiveBrowserStorage: ["0005-guessing-rules-are-in-no-preset"],
  noStackInResponse: ["0005-guessing-rules-are-in-no-preset"],
  noSuiteQLSelectStar: ["0005-guessing-rules-are-in-no-preset"],
  noSuiteQLSystemNoteJoin: ["0005-guessing-rules-are-in-no-preset"],
  noSuiteScript21OnlyModule: ["0004-assume-suitescript-2-1-only"],
  noUntaggedSuiteScript1: [
    "0004-assume-suitescript-2-1-only",
    "0013-rule-severity-means-it-breaks-or-it-should-not-be-done",
  ],
  noWeakHash: [
    "0005-guessing-rules-are-in-no-preset",
    "0013-rule-severity-means-it-breaks-or-it-should-not-be-done",
  ],
  requireLogModule: [
    "0006-suitescript-globals-have-two-opposite-loading-styles",
  ],
};

/** Rules whose behavior claims rest on a verification (a page in docs/verification/results), by rule name. */
export const VERIFICATIONS: Record<string, string[]> = {
  entryPoints: ["client-recalc-entry-point", "client-recalc-not-called"],
  noBlockedHttpsHeader: [
    "https-blocked-headers",
    "https-get-headers-harmless",
    "https-request-headers-harmless",
    "https-get-headers-host-length",
    "https-request-headers-host-length",
    "https-get-headers-chunked",
    "https-request-headers-chunked",
  ],
  noBlockedResponseHeader: [
    "suitelet-hsts-header",
    "suitelet-blocked-header-control",
  ],
  noClientLog: ["client-log-form-level"],
  noDeprecatedMember: ["https-request-suitelet"],
  noEntryPointPositionalParams: ["entry-point-positional-params"],
  noErrorStringify: ["error-serialisation"],
  noFindLineGreaterThanZero: ["record-sublist-line-index"],
  noGlobalShadowing: ["globals-shadowing", "globals-shadowing-suitelet"],
  noInsecureCookie: ["suitelet-set-cookie"],
  noInvalidEnumMember: [
    "crypto-hashalg",
    "serverwidget-options",
    "record-type-members",
  ],
  noInvalidJsonLiteral: ["json-parse-invalid"],
  noInvalidModules: ["n-types-load"],
  noMixedRecordMode: ["record-mode-mismatch"],
  noModernSyntaxInSuiteScript20: [
    "es2015-syntax-in-2-0-entry",
    "apiversion-tag-in-library-body",
  ],
  noModuleScopeApiCalls: [
    "module-scope-record-calls",
    "module-scope-search-call",
    "module-scope-runtime-calls",
  ],
  noOldApiVersion: [
    "apiversion-tag-in-library-body",
    "script-record-api-version",
  ],
  noOneBasedSublistLoop: ["record-sublist-line-index"],
  noPositionalOptions: ["search-createcolumn-string"],
  noRequestDrivenAccess: ["file-create-name-traversal"],
  noRestletStringReturn: ["restlet-string-return"],
  noSecretKeyGuidAndSecret: ["crypto-api-secret"],
  noServerLocaleDateString: [
    "date-locale-string",
    "server-locale-date",
    "server-locale-timezone",
    "format-parse-timezone",
  ],
  noServerPromiseUnsupported: [
    "server-promise-members",
    "server-promise-members-suitelet",
    "server-promise-members-scheduled",
    "server-promise-members-mapreduce",
    "server-promises-other-modules",
    "server-promises",
    "server-promises-record",
    "server-promises-modules",
  ],
  noStackInResponse: ["error-serialisation", "suitelet-write-error"],
  noStringCryptoKey: ["crypto-hmac-algorithms", "crypto-api-secret"],
  noSubrecordCommit: ["suitescript-1-methods"],
  noSuiteQLLimit: ["suiteql-syntax"],
  noSuiteScript1Api: ["suitescript-1-methods"],
  noSuiteScript21OnlyModule: ["suitescript-2-1-only-modules"],
  noToSource: ["to-source"],
  noUnsupportedServerWidgetFieldType: ["serverwidget-options"],
  noWeakHash: [
    "crypto-hashalg",
    "crypto-hmac-algorithms",
    "crypto-api-secret",
    "https-securestring-hash",
    "certificate-signing",
  ],
  preferCreateColumnOptions: ["search-createcolumn-string"],
  preferEntryPointInit: ["module-scope-runtime-calls"],
  preferLookupFields: ["governance-lookup-fields"],
  preferSubmitFields: ["governance-lookup-fields"],
  preferUtilEach: ["util-each"],
  preferUtilExtend: ["util-extend"],
  preferUtilTypeChecks: ["util-type-checks", "util-isobject"],
  requireApiVersion: [
    "apiversion-invalid-value",
    "sdf-validate-tags",
    "apiversion-tag-in-library-body",
    "script-record-api-version",
    "missing-apiversion-tag",
  ],
  requireApiVersion21: [
    "engine-untagged",
    "engine-tagged-2-0",
    "engine-module-under-2-0-entry",
    "engine-20-to-21-switch",
  ],
  requireArrayOption: ["email-send-scalar-cc", "recordview-scalar-fields"],
  requireClientValidateReturn: [
    "client-validate-async",
    "client-validate-no-return",
  ],
  requireCustpagePrefix: ["custpage-prefix"],
  requireScriptType: [
    "sdf-validate-tags",
    "nscripttype-value-case",
    "spa-client-script-type",
    "custom-gl-plugin-21",
    "missing-scripttype-tag",
  ],
  requireServerWidgetOptions: ["serverwidget-options"],
};

/**
 * Verifications that ran but did not confirm a rule's claim, by rule name. The rule page links
 * them; the README's Verified column does not, since the claim still rests on its source.
 */
export const UNCONFIRMED: Record<string, string[]> = {
  requireOrderByForPagedSuiteQL: ["suiteql-paged-order-by"],
};

/** Descriptions and Biome documentation slugs for the native rules in `NATIVE_RULES`. */
export const NATIVE_INFO: Record<
  string,
  { description: string; slug: string }
> = {
  noAlert: {
    description:
      'No `alert`, `confirm` or `prompt`; use `N/ui/dialog` or `N/ui/message` (SAFE guide: `dialog.alert()`, "NOT alert()")',
    slug: "no-alert",
  },
  noGlobalEval: {
    description: 'No `eval()` (Oracle\'s OWASP skill: "Never use `eval`")',
    slug: "no-global-eval",
  },
  noImpliedEval: {
    description:
      "No `new Function()` or string-form `setTimeout`/`setInterval` (OWASP skill)",
    slug: "no-implied-eval",
  },
  noUndeclaredVariables: {
    description:
      "No undeclared variables: a read throws `ReferenceError`, and so does an assignment under `'use strict'`, which 2.0 ignored and 2.1 honours (Oracle, [Strict Mode](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/subsect_159526433919.html); verified: [strict-mode](docs/verification/results/strict-mode.md))",
    slug: "no-undeclared-variables",
  },
  noVar: {
    description:
      'Use `const`/`let`, not `var` (upgrade skill: "Modernize JavaScript")',
    slug: "no-var",
  },
  useConst: {
    description: "Use `const` for never-reassigned bindings (upgrade skill)",
    slug: "use-const",
  },
  useForOf: {
    description:
      "Use `for...of` where the index is only used to read (upgrade skill)",
    slug: "use-for-of",
  },
  useIncludes: {
    description:
      "Use `includes`, not `indexOf` (upgrade skill; needs type information, so it may report nothing)",
    slug: "use-includes",
  },
  useTemplate: {
    description:
      "Use template literals, not string concatenation (upgrade skill)",
    slug: "use-template",
  },
};
