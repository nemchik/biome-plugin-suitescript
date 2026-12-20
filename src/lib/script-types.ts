// SuiteScript script types (the valid `@NScriptType` values) and the entry points
// each one supports. A value is valid when one of its sources shows it; each
// entry records where it comes from (spec #192, #210). Four values on Oracle's JSDoc
// Tags page are left out: NetSuite rejects `EmailCapturePlugin`,
// `ConsolidatedRateAdjustorPlugin`, `PromotionsPlugin` and `ShippingPartnersPlugin`
// as unsupported 2.1 script types at File Cabinet upload, and `EmailCapturePlugin` at
// SDF deploy too (verified, 2026.2: docs/verification/results/nscripttype-value-case.md,
// C-033). `CustomGLPlugin` stays: a 2.1 Custom GL Lines plug-in runs
// (docs/verification/results/custom-gl-plugin-21.md).
export interface ScriptType {
  name: string;
  entryPoints: string[];
  /** Where the value comes from: Oracle pages by title and id, or a file in a package. */
  sources: string[];
}

const HELP = "https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/";
/** Oracle, "SuiteScript 2.1 JSDoc Tags": 20 `@NScriptType` values, 16 of them accepted. */
const JSDOC_TAGS = `${HELP}bridgehead_4387808822.html`;
/** Oracle's SDF templates, in `@oracle/suitecloud-sdk-core` (build/resources/templates/suitescript/). */
const SDF_TEMPLATE = (file: string) =>
  `@oracle/suitecloud-sdk-core template ${file}`;
/** `@hitc/netsuite-types`, the entry point context types in `N/types.d.ts`. */
const TYPINGS = (namespace: string) =>
  `@hitc/netsuite-types N/types.d.ts EntryPoints.${namespace}`;
/** Oracle's SAFE guide skill, script types table. */
const SAFE = ".agents/skills/netsuite-sdf-safe-guide/SKILL.md (script types)";

export const SCRIPT_TYPES: ScriptType[] = [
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
    entryPoints: ["handle"],
    name: "EventSubscriber",
    sources: [JSDOC_TAGS],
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
    name: "PaymentGatewayPlugin",
    sources: [JSDOC_TAGS],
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

/**
 * The `@NScriptType` values NetSuite's tag validator knows, lower case: the second
 * list in its FAILED_TO_VALIDATE_SCRIPT_FILE message ("valid values are:
 * @NScriptType [...]", verified, 2026.2:
 * docs/verification/results/library-load-tags-and-modules.md). A value outside it
 * is refused on File Cabinet upload, by `N/file` save and at script record creation
 * (unrunnable-entry-scripts.md). A value in it is not
 * always accepted in a 2.1 file: the message's first list, of supported 2.1 types,
 * leaves out the types of some of these values, and upload refused five of them in a
 * 2.1 file (nscripttype-value-case.md, "The message holds two lists"; C-033).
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
 * Cabinet upload and at SDF script object creation (C-033, nscripttype-value-case.md).
 */
const REFUSED_IN_2_1 = new Set([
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
