import assert from "node:assert/strict";
import { test } from "node:test";
import { RULES } from "../scripts/rule-sources.ts";
import { PRESET_NAMES } from "../scripts/sources.ts";
import { movedIn2, nativeRules } from "./helpers.ts";

// Every rule in the manifest of 1.1.1, the last 1.x release. Fixed: 1.x is done.
const RULES_IN_1 = `
entryPoints
logRequireDetails
logRequireTitle
moduleVars
noAmdName
noAmdNameInScript
noApiCallInDefine
noAuthorizationHeaderInInternalRequest
noBeforeSubmitRecordReload
noBlockedHttpsHeader
noBlockedResponseHeader
noBrowserGlobals
noClientLog
noConflictingClientScriptProps
noDeprecatedMember
noDynamicRequire
noDynamicSuiteQL
noEmptyEntryPoints
noEntryPointPositionalParams
noErrorInstanceof
noErrorStringify
noExtraDeps
noExtraParams
noFindLineGreaterThanZero
noGlobalShadowing
noHardcodedAccountUrls
noHardcodedAuthPasswords
noHardcodedInternalIds
noHardcodedSecrets
noHeaderUnderscores
noInnerHtml
noInsecureCookie
noInsecureHttpsUrl
noInsecureRandom
noInvalidDefine
noInvalidEnumMember
noInvalidJsonLiteral
noInvalidModules
noLocationHeader
noLogModule
noMapReduceSearchResults
noMissingModules
noMixedRecordMode
noModernSyntaxInSuiteScript20
noModuleExtensions
noModuleScopeApiCalls
noMultipleDefine
noNestedDefineInScript
noOldApiVersion
noOneBasedSublistLoop
noPositionalOptions
noPostMessageWildcard
noPublicFileUpload
noPublicSavedSearch
noQueryColumnFieldAndFormula
noRecordInLoop
noRequestDrivenAccess
noRequireInsteadOfDefine
noRestletStringReturn
noSecretKeyGuidAndSecret
noSensitiveBrowserStorage
noSensitiveLog
noServerConsole
noServerLocaleDateString
noServerPromiseUnsupported
noStackInResponse
noStringCryptoKey
noSubrecordCommit
noSuiteQLLimit
noSuiteQLSelectStar
noSuiteQLSystemNoteJoin
noSuiteQLTypeInSearch
noSuiteScript1Api
noSuiteScript20SyntaxError
noSuiteScript21OnlyDependency
noSuiteScript21OnlyModule
noToSource
noUnknownModuleDependency
noUnknownModuleMember
noUnknownOptions
noUnsafeCsp
noUnsupportedScriptType
noUnsupportedServerWidgetFieldType
noUntaggedSuiteScript1
noUtilModule
noWeakHash
noWeakOriginCheck
noWildcardCors
noWrongScriptTypeModules
preferCreateColumnOptions
preferEntryPointInit
preferLookupFields
preferSubmitFields
preferUserEventTypeEnum
preferUtilEach
preferUtilExtend
preferUtilTypeChecks
requireApiVersion
requireApiVersion21
requireArrayOption
requireClientValidateReturn
requireCustpagePrefix
requireDefineInScript
requireEachReturn
requireEntryPoint
requireLogModule
requireOptions
requireOrderByForPagedSuiteQL
requireQueryOptions
requireScriptType
requireServerResponseOptions
requireServerWidgetOptions
requireUtilModule
requireValidApiVersion
`
  .trim()
  .split("\n");

const moved = movedIn2();
const presets = (names: Iterable<string>) =>
  [...names].filter((name) => name.includes("/"));
const rules = (names: Iterable<string>) =>
  [...names].filter((name) => !name.includes("/"));

test("the 2.0 table lists every 1.x rule that is gone, and no other", () => {
  assert.deepEqual(
    rules(moved.keys()).sort(),
    RULES_IN_1.filter((name) => !Object.hasOwn(RULES, name)).sort(),
  );
});

test("every new name in the 2.0 table exists, in this plugin or in Biome", () => {
  const known = new Set([
    ...Object.keys(RULES),
    ...Object.values(nativeRules()).flat(),
  ]);
  const now = [...moved.values()].flat();
  assert.deepEqual(
    rules(now).filter((name) => !known.has(name)),
    [],
  );
  const published = PRESET_NAMES.flatMap((name) => [
    `configs/${name}`,
    `presets/${name}`,
  ]);
  assert.deepEqual(presets(moved.keys()), ["configs/all", "presets/all"]);
  assert.deepEqual(
    presets(now).filter((name) => !published.includes(name)),
    [],
  );
});
