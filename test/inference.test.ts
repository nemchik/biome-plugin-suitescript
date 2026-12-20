import assert from "node:assert/strict";
import { test } from "node:test";
import {
  declaredProblems,
  inferredProblems,
  inferScriptType,
  typeByName,
} from "../src/lib/inference.ts";
import { SCRIPT_TYPES } from "../src/lib/script-types.ts";

test("generic names alone never imply a script", () => {
  assert.equal(
    inferScriptType(["get", "post", "map", "run", "render"]),
    undefined,
  );
});

test("a distinctive entry point implies its script type", () => {
  const inferred = inferScriptType(["beforeLoad", "afterSubmit"]);
  assert.deepEqual(
    inferred?.types.map((t) => t.name),
    ["UserEventScript"],
  );
});

test("mixed entry points have no single script type", () => {
  assert.equal(inferScriptType(["pageInit", "execute"])?.types.length, 0);
  assert.match(
    inferredProblems(["pageInit", "execute"])[0] ?? "",
    /do not belong/,
  );
});

test("map/reduce needs getInputData and map or reduce", () => {
  assert.deepEqual(inferredProblems(["getInputData", "map"]), []);
  assert.match(
    inferredProblems(["getInputData"])[0] ?? "",
    /requires entry point map or reduce/,
  );
  assert.deepEqual(inferredProblems(["map", "reduce"]), []);
});

test("a declared type is checked against what is returned", () => {
  assert.deepEqual(declaredProblems("Suitelet", ["onRequest"]), []);
  assert.match(
    declaredProblems("UserEventScript", ["execute"])[0] ?? "",
    /does not support/,
  );
  assert.match(
    declaredProblems("Suitelet", [])[0] ?? "",
    /Return at least one valid Suitelet/,
  );
});

test("script types are matched case-insensitively", () => {
  assert.equal(typeByName("suitelet")?.name, "Suitelet");
  assert.equal(typeByName("Nope"), undefined);
});

// Spec #192: Oracle's JSDoc tags page lists 20 values, of which NetSuite does not
// support one in 2.1, EmailCapturePlugin (docs/verification/results/nscripttype-value-case.md,
// C-033); the SDF templates add two; the others stay where a full read of their Oracle
// page shows the value (#210), or NetSuite's tag value list does (ADR 0016, amendment
// 2026-12-20).
const VALID_SCRIPT_TYPES = [
  // Oracle, "SuiteScript 2.1 JSDoc Tags"
  "BundleInstallationScript",
  "ConsolidatedRateAdjustorPlugin",
  "CustomGLPlugin",
  "ClientScript",
  "CustomTool",
  "EventSubscriber",
  "MapReduceScript",
  "MassUpdateScript",
  "PaymentGatewayPlugin",
  "PluginTypeImpl",
  "Portlet",
  "PromotionsPlugin",
  "Restlet",
  "ScheduledScript",
  "ShippingPartnersPlugin",
  "Suitelet",
  "TaxCalculationPlugin",
  "UserEventScript",
  "WorkflowActionScript",
  // Oracle's SDF templates
  "SDFInstallationScript",
  "CustomRecordActionScript",
  // their own Oracle pages
  "SpaServerScript",
  "BankConnectivityPlugin",
  "DatasetBuilderPlugin",
  "WorkbookBuilderPlugin",
  "FiConnectivityPlugin",
  "FiParserPlugin",
  // NetSuite's tag value list
  "AdvancedRevRecPlugin",
  "WebApplication",
  "ocrplugin",
  "plugintype",
];

test("the valid @NScriptType values are the union of the sources, each with its source", () => {
  assert.deepEqual(
    SCRIPT_TYPES.map((t) => t.name).sort(),
    [...VALID_SCRIPT_TYPES].sort(),
  );
  for (const type of SCRIPT_TYPES) assert.ok(type.sources.length, type.name);
  assert.equal(typeByName("SpaClientScript"), undefined);
  assert.equal(typeByName("EmailCapturePlugin"), undefined);
  assert.equal(typeByName("BankStatementParserPlugin"), undefined);
  assert.equal(typeByName("PlatformExtensionPlugin"), undefined);
  assert.equal(typeByName("example"), undefined);
  assert.equal(typeByName("testplugin"), undefined);
});

test("a custom record action script returns isQualified and executeAction", () => {
  assert.deepEqual(
    inferScriptType(["isQualified", "executeAction"])?.types.map((t) => t.name),
    ["CustomRecordActionScript"],
  );
});

test("a client script's 1.0 recalc points to sublistChanged", () => {
  assert.match(
    declaredProblems("ClientScript", ["recalc"])[0] ?? "",
    /'recalc' is SuiteScript 1.0.*'sublistChanged'/,
  );
  assert.deepEqual(declaredProblems("Restlet", ["get", "recalc"]), []);
  assert.deepEqual(inferredProblems(["recalc"]), []);
});

test("a library returning only generic FI plug-in names is not a script", () => {
  assert.equal(inferScriptType(["getAccounts", "parseData"]), undefined);
  assert.deepEqual(
    inferScriptType(["parseData", "getExpenseCodes"])?.types.map((t) => t.name),
    ["FiParserPlugin"],
  );
});
