// SuiteScript script types (the valid `@NScriptType` values) and the entry points
// each one supports. A value is valid when it is confirmed to exist: an Oracle skill
// or Oracle page cites it, or a verification shows NetSuite knows it (its tag value
// list, or a script record created from it). Each entry records where it comes from
// (spec #192, #210). A refusal in an account where the type's feature is off, or for
// a type SDF has no script object for, is not evidence against a value: no account
// has every feature on (ADR 0016, amendment 2026-12-20). So
// `ConsolidatedRateAdjustorPlugin`, `PromotionsPlugin`, `ShippingPartnersPlugin`,
// `AdvancedRevRecPlugin` and `WebApplication` are valid, though File Cabinet upload
// refused each in a 2.1 file in the sandbox
// (docs/verification/results/nscripttype-value-case.md, C-033). `BankConnectivityPlugin`
// is valid too, but refused in a 2.1 file (REFUSED_IN_2_1 below): upload refused it with
// the one feature Oracle says it needs on, and Oracle's only sample is 2.0. Three
// values are left out because NetSuite does not support them in 2.1 with no feature
// involved: `EmailCapturePlugin` (1.0 only in Oracle's "Available Core Plug-ins"
// table), `BankStatementParserPlugin` and `PlatformExtensionPlugin`, refused at upload
// and at SDF script object creation (REFUSED_IN_2_1 below). `CustomGLPlugin` stays: a
// 2.1 Custom GL Lines plug-in runs (docs/verification/results/custom-gl-plugin-21.md).
// Two values come only from NetSuite's tag value list and keep its lower-case
// spelling, since no Oracle page gives another (`ocrplugin`, `plugintype`; any case
// matches, C-041); their internal types (OCRPLUGIN, PLUGINTYPEIMPL) are in NetSuite's
// list of types supported for 2.1. `example` and `testplugin` are in the same lists
// but are left out by maintainer decision (2026-12-20): internal values, not real
// script types, so requireScriptType reports them. A value with no known entry point
// names has `entryPoints: []`, so no rule checks what
// it returns.
export interface ScriptType {
  name: string;
  entryPoints: string[];
  /** Where the value comes from: Oracle pages by title and id, or a file in a package. */
  sources: string[];
}

const HELP = "https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/";
/** Oracle, "SuiteScript 2.1 JSDoc Tags": 20 `@NScriptType` values, 19 of them accepted. */
const JSDOC_TAGS = `${HELP}bridgehead_4387808822.html`;
/** Oracle's SDF templates, in `@oracle/suitecloud-sdk-core` (build/resources/templates/suitescript/). */
const SDF_TEMPLATE = (file: string) =>
  `@oracle/suitecloud-sdk-core template ${file}`;
/** `@hitc/netsuite-types`, the entry point context types in `N/types.d.ts`. */
const TYPINGS = (namespace: string) =>
  `@hitc/netsuite-types N/types.d.ts EntryPoints.${namespace}`;
/**
 * NetSuite's own `@NScriptType` value list, the second list in its
 * FAILED_TO_VALIDATE_SCRIPT_FILE message (verified, 2026.2).
 */
const TAG_VALUE_LIST =
  "NetSuite tag value list (docs/verification/results/library-load-tags-and-modules.md)";
/** Oracle's SAFE guide skill, script types table. */
const SAFE = ".agents/skills/netsuite-sdf-safe-guide/SKILL.md (script types)";

export const SCRIPT_TYPES: ScriptType[] = [
  {
    entryPoints: [],
    name: "AdvancedRevRecPlugin",
    sources: [
      TAG_VALUE_LIST,
      "SuiteCloud CLI SDF object type advancedrevrecplugin (docs/verification/results/nscripttype-value-case.md)",
    ],
  },
  {
    entryPoints: [
      "getRequiredConfigurationFields",
      "downloadPreviousDayBankStatementFile",
    ],
    name: "BankConnectivityPlugin",
    sources: [`${HELP}section_3910289724.html`],
  },
  {
    entryPoints: [
      "afterInstall",
      "afterUpdate",
      "beforeInstall",
      "beforeUninstall",
      "beforeUpdate",
    ],
    name: "BundleInstallationScript",
    sources: [JSDOC_TAGS],
  },
  {
    entryPoints: [
      "fieldChanged",
      "lineInit",
      "pageInit",
      "postSourcing",
      "saveRecord",
      "sublistChanged",
      "validateDelete",
      "validateField",
      "validateInsert",
      "validateLine",
      "localizationContextEnter",
      "localizationContextExit",
    ],
    name: "ClientScript",
    sources: [JSDOC_TAGS],
  },
  {
    entryPoints: [],
    name: "ConsolidatedRateAdjustorPlugin",
    sources: [JSDOC_TAGS, TAG_VALUE_LIST],
  },
  {
    entryPoints: ["customizeGlImpact"],
    name: "CustomGLPlugin",
    sources: [JSDOC_TAGS],
  },
  {
    entryPoints: ["executeAction", "isQualified"],
    name: "CustomRecordActionScript",
    sources: [
      SDF_TEMPLATE("ss_2_1_custom_record_action_impl.js"),
      TYPINGS("CustomRecordAction"),
    ],
  },
  {
    entryPoints: [],
    name: "CustomTool",
    sources: [JSDOC_TAGS],
  },
  {
    entryPoints: ["createDataset"],
    name: "DatasetBuilderPlugin",
    sources: [`${HELP}article_160129974584.html`],
  },
  {
    // Oracle and the type definitions document `handle(options)`. That NetSuite accepts it
    // is unverified: Oracle says these scripts deploy only through SDF, which was not tried
    // (docs/verification/results/nscripttype-value-case.md, note of 2026-12-23).
    entryPoints: ["handle"],
    name: "EventSubscriber",
    sources: [
      JSDOC_TAGS,
      `${HELP}article_9100524954.html`,
      `${HELP}article_9100524953.html`,
      `${HELP}article_6163616630.html`,
      TYPINGS("EventSubscriber"),
    ],
  },
  {
    entryPoints: [
      "getConfigurationIFrameUrl",
      "getAccounts",
      "getTransactionData",
    ],
    name: "FiConnectivityPlugin",
    sources: [
      `${HELP}section_157851408518.html`,
      TYPINGS("Plugins.FiConnectivity"),
      TAG_VALUE_LIST,
      "SDF created a 2.1 FICONNECTIVITY script record (docs/verification/results/n-plugins-modules.md)",
    ],
  },
  {
    entryPoints: [
      "getConfigurationPageUrl",
      "parseData",
      "getStandardTransactionCodes",
      "getExpenseCodes",
    ],
    name: "FiParserPlugin",
    sources: [
      `${HELP}section_159078138928.html`,
      TYPINGS("Plugins.FiParser"),
      TAG_VALUE_LIST,
      "Create Script Record recognised it as FIPARSER, no record saved (docs/verification/results/nscripttype-value-case.md)",
    ],
  },
  {
    entryPoints: ["getInputData", "map", "reduce", "summarize"],
    name: "MapReduceScript",
    sources: [JSDOC_TAGS],
  },
  {
    entryPoints: ["each"],
    name: "MassUpdateScript",
    sources: [JSDOC_TAGS],
  },
  {
    entryPoints: [],
    name: "ocrplugin",
    sources: [TAG_VALUE_LIST],
  },
  {
    entryPoints: [],
    name: "PaymentGatewayPlugin",
    sources: [JSDOC_TAGS],
  },
  {
    entryPoints: [],
    name: "plugintype",
    sources: [TAG_VALUE_LIST],
  },
  {
    entryPoints: [],
    name: "PluginTypeImpl",
    sources: [JSDOC_TAGS],
  },
  {
    entryPoints: ["render"],
    name: "Portlet",
    sources: [JSDOC_TAGS],
  },
  {
    entryPoints: [],
    name: "PromotionsPlugin",
    sources: [JSDOC_TAGS, TAG_VALUE_LIST],
  },
  {
    entryPoints: ["delete", "get", "post", "put"],
    name: "Restlet",
    sources: [JSDOC_TAGS],
  },
  {
    entryPoints: ["execute"],
    name: "ScheduledScript",
    sources: [JSDOC_TAGS],
  },
  {
    entryPoints: ["run"],
    name: "SDFInstallationScript",
    sources: [
      SDF_TEMPLATE("ss_2_1_sdf_installation.js"),
      SAFE,
      TYPINGS("SDFInstallation"),
    ],
  },
  {
    entryPoints: ["initializeSpa"],
    name: "SpaServerScript",
    sources: [`${HELP}article_161796599785.html`],
  },
  {
    entryPoints: [],
    name: "ShippingPartnersPlugin",
    sources: [JSDOC_TAGS, TAG_VALUE_LIST],
  },
  {
    entryPoints: ["onRequest"],
    name: "Suitelet",
    sources: [JSDOC_TAGS],
  },
  {
    entryPoints: [],
    name: "TaxCalculationPlugin",
    sources: [JSDOC_TAGS],
  },
  {
    entryPoints: ["afterSubmit", "beforeLoad", "beforeSubmit"],
    name: "UserEventScript",
    sources: [JSDOC_TAGS],
  },
  {
    entryPoints: [],
    name: "WebApplication",
    sources: [TAG_VALUE_LIST],
  },
  {
    entryPoints: ["createWorkbook"],
    name: "WorkbookBuilderPlugin",
    sources: [`${HELP}article_160131052559.html`],
  },
  {
    entryPoints: ["onAction"],
    name: "WorkflowActionScript",
    sources: [JSDOC_TAGS],
  },
];

/** The client entry points that return true or false, for NetSuite to accept or reject. */
export const CLIENT_VALIDATORS = [
  "saveRecord",
  "validateField",
  "validateLine",
  "validateInsert",
  "validateDelete",
];

/**
 * The `@NScriptType` values NetSuite's tag validator knows, lower case: the second
 * list in its FAILED_TO_VALIDATE_SCRIPT_FILE message ("valid values are:
 * @NScriptType [...]", verified, 2026.2:
 * docs/verification/results/library-load-tags-and-modules.md). A value outside it
 * is refused on File Cabinet upload, by `N/file` save and at script record creation
 * (unrunnable-entry-scripts.md). A value in it confirms the type exists, but is not
 * always accepted in a 2.1 file: the message's first list, of supported 2.1 types,
 * leaves out the types of some of these values, and upload refused nine of them in a
 * 2.1 file in the sandbox (nscripttype-value-case.md, both rounds; C-033). Only the
 * four in REFUSED_IN_2_1 are refused with no account feature off.
 */
export const NETSUITE_SCRIPT_TYPE_VALUES = new Set([
  "advancedrevrecplugin",
  "bankconnectivityplugin",
  "bankstatementparserplugin",
  "bundleinstallationscript",
  "clientscript",
  "consolidatedrateadjustorplugin",
  "customglplugin",
  "customrecordactionscript",
  "customtool",
  "datasetbuilderplugin",
  "emailcaptureplugin",
  "eventsubscriber",
  "example",
  "ficonnectivityplugin",
  "fiparserplugin",
  "mapreducescript",
  "massupdatescript",
  "ocrplugin",
  "paymentgatewayplugin",
  "platformextensionplugin",
  "plugintype",
  "plugintypeimpl",
  "portlet",
  "promotionsplugin",
  "restlet",
  "scheduledscript",
  "sdfinstallationscript",
  "shippingpartnersplugin",
  "spaserverscript",
  "suitelet",
  "taxcalculationplugin",
  "testplugin",
  "usereventscript",
  "webapplication",
  "workbookbuilderplugin",
  "workflowactionscript",
]);

/**
 * The values NetSuite lists but refuses as unsupported 2.1 script types both on File
 * Cabinet upload and at SDF script object creation, with no account feature involved
 * (C-033, nscripttype-value-case.md): NetSuite does not support them in 2.1, and
 * Oracle's "Available Core Plug-ins" table lists Email Capture as 1.0 only. Also
 * `bankconnectivityplugin`, which has no SDF object: upload refused it with Server
 * SuiteScript, the one feature Oracle says it needs, on, and Oracle's only sample is
 * 2.0. They are reported although such a plug-in may still work in an older version
 * (ADR 0016, amendment 2026-12-20).
 */
const REFUSED_IN_2_1 = new Set([
  "bankconnectivityplugin",
  "bankstatementparserplugin",
  "emailcaptureplugin",
  "platformextensionplugin",
]);

/**
 * Whether NetSuite refuses a 2.1 file with this `@NScriptType` value on every path:
 * an empty value or one outside its list, or one it lists but refuses as an
 * unsupported 2.1 type at upload and at SDF deploy (REFUSED_IN_2_1, C-033). Not
 * `SpaClientScript`: upload refuses it, but SDF and the SPA runtime ignore it
 * (C-022, docs/verification/results/spa-client-script-type.md).
 */
export function netSuiteRefusesScriptType(value: string | undefined): boolean {
  if (!value) return true;
  const lower = value.toLowerCase();
  if (lower === "spaclientscript") return false;
  return REFUSED_IN_2_1.has(lower) || !NETSUITE_SCRIPT_TYPE_VALUES.has(lower);
}
