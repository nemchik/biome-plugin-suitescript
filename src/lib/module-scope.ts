import type { AnyJsAstNode, JsCallExpression } from "@biomejs/runtime/plugin";
import { pairs, parseDefine } from "./define.ts";

const FUNCTIONS = [
  "JS_FUNCTION_EXPRESSION",
  "JS_ARROW_FUNCTION_EXPRESSION",
  "JS_FUNCTION_DECLARATION",
  "JS_METHOD_OBJECT_MEMBER",
  "JS_METHOD_CLASS_MEMBER",
];

/** A call that runs while the `define()` callback runs, on an `N/` module. */
export interface ModuleScopeCall {
  node: AnyJsAstNode;
  /** What a message names: the callee as written (`search.lookupFields.promise`), or for a chained method `getRange() on an N/search object`. */
  label: string;
  /** The module the call chain starts from, for example `N/search`. */
  module: string;
  /** The method called, without `.promise`: `lookupFields`. */
  method: string;
  /** True for `search.load()`, false for a method on what a module call returned (`search.create().run()`). */
  direct: boolean;
}

/** The identifier a member or call chain starts from (`search` in `search.create().run()`). */
function chainRoot(node: AnyJsAstNode | undefined): AnyJsAstNode | undefined {
  let current = node;
  while (
    current?.kind === "JS_CALL_EXPRESSION" ||
    current?.kind === "JS_STATIC_MEMBER_EXPRESSION"
  ) {
    current = current.children()[0];
  }
  return current?.kind === "JS_IDENTIFIER_EXPRESSION" ? current : undefined;
}

/**
 * The calls on an `N/` module (or on what one returned) that run while a
 * `define()` callback runs: everything outside the functions it declares. N/log
 * and N/util are left out: they are globals (ADR 0006), not APIs that need the
 * script running.
 */
export function moduleScopeCalls(call: JsCallExpression): ModuleScopeCall[] {
  const def = parseDefine(call);
  if (!def?.body) return [];
  const modules = new Map<string, string>();
  for (const d of pairs(def)) {
    if (
      d.param &&
      d.name?.startsWith("N/") &&
      d.name !== "N/log" &&
      d.name !== "N/util"
    ) {
      modules.set(d.param.text, d.name);
    }
  }
  const found: ModuleScopeCall[] = [];
  const visit = (n: AnyJsAstNode): void => {
    if (FUNCTIONS.includes(n.kind)) return;
    if (n.kind === "JS_CALL_EXPRESSION") {
      let callee = n.children()[0];
      // `search.lookupFields.promise()` is `search.lookupFields()`.
      if (
        callee?.kind === "JS_STATIC_MEMBER_EXPRESSION" &&
        callee.children()[1]?.text === "promise"
      ) {
        callee = callee.children()[0];
      }
      if (callee?.kind === "JS_STATIC_MEMBER_EXPRESSION") {
        const [object, member] = callee.children();
        const root = chainRoot(object);
        const module = root ? modules.get(root.text) : undefined;
        if (module && member) {
          const direct = object?.kind === "JS_IDENTIFIER_EXPRESSION";
          found.push({
            direct,
            label: direct
              ? `${n.children()[0]?.text}()`
              : `${member.text}() on an ${module} object`,
            method: member.text,
            module,
            node: n,
          });
        }
      }
    }
    for (const child of n.children()) visit(child);
  };
  for (const child of def.body.children()) visit(child);
  return found;
}

// Oracle's governance table, "SuiteScript 2.1 API Governance" (Tier 3,
// https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_157072844224.html),
// read in full: every module function it lists with a cost other than "None".
const GOVERNED_FUNCTIONS: Record<string, string[]> = {
  "N/action": ["executeBulk"],
  "N/auth": ["changeEmail", "changePassword"],
  "N/certificateControl": [
    "createCertificate",
    "deleteCertificate",
    "findCertificates",
    "findUsages",
    "loadCertificate",
  ],
  "N/config": ["load"],
  "N/crypto/certificate": [
    "createSigner",
    "createVerifier",
    "signXml",
    "verifyXmlSignature",
  ],
  "N/currency": ["exchangeRate"],
  "N/dataset": ["describe", "list", "listPaged", "load"],
  "N/documentCapture": ["documentToStructure", "documentToText"],
  "N/email": ["send", "sendBulk", "sendCampaignEvent"],
  "N/file": ["delete", "load"],
  "N/format/i18n": ["getCurrencyFormatter", "getNumberFormatter"],
  "N/http": ["delete", "get", "post", "put", "request"],
  "N/https": [
    "delete",
    "get",
    "post",
    "put",
    "request",
    "requestRestlet",
    "requestSuiteTalkRest",
  ],
  "N/https/clientCertificate": ["delete", "get", "post", "put", "request"],
  "N/keyControl": ["createKey", "deleteKey", "findKeys", "loadKey"],
  "N/llm": [
    "embed",
    "evaluatePrompt",
    "evaluatePromptStreamed",
    "generateText",
    "generateTextStreamed",
    "reRank",
  ],
  "N/machineTranslation": ["translate"],
  "N/piremoval": ["deleteTask"],
  "N/query": ["delete", "load", "runSuiteQL", "runSuiteQLPaged"],
  "N/record": [
    "attach",
    "copy",
    "create",
    "delete",
    "detach",
    "load",
    "submitFields",
    "transform",
  ],
  "N/recordContext": ["getContext"],
  "N/redirect": ["toSavedSearch", "toSavedSearchResult"],
  "N/render": [
    "bom",
    "packingSlip",
    "pickingTicket",
    "statement",
    "transaction",
    "xmlToPdf",
  ],
  "N/search": ["delete", "duplicates", "global", "load", "lookupFields"],
  "N/suiteAppInfo": [
    "isBundleInstalled",
    "isSuiteAppInstalled",
    "listBundlesContainingScripts",
    "listInstalledBundles",
    "listInstalledSuiteApps",
    "listSuiteAppsContainingScripts",
  ],
  "N/task/accounting/recognition": ["checkStatus"],
  "N/transaction": ["void"],
  "N/translation": ["get", "load"],
  "N/workbook": ["list", "loadWorkbook"],
  "N/workflow": ["initiate", "trigger"],
};

// The same table's governed object methods, for a chain that starts from the
// module (`search.create().run().getRange()`, `cache.getCache().get()`). Methods
// that share a name with an ungoverned one on another object of the module
// (`format/i18n`'s `format`) are left out. Record.save is left out because the
// chain's first call (`record.create`, `record.load`) is already governed.
const GOVERNED_METHODS: Record<string, string[]> = {
  "N/cache": ["get", "put", "remove"],
  "N/certificateControl": ["save"],
  "N/dataset": ["run", "runPaged", "save"],
  "N/file": ["save"],
  "N/keyControl": ["save"],
  "N/query": ["run", "runPaged"],
  "N/search": ["each", "fetch", "getRange", "next", "prev", "runPaged", "save"],
  "N/sftp": [
    "download",
    "list",
    "makeDirectory",
    "move",
    "removeDirectory",
    "removeFile",
    "upload",
  ],
  "N/task": ["submit"],
  "N/task/accounting/recognition": ["submit"],
  "N/workbook": ["runPivot"],
};

/** True when Oracle's governance table gives the call a cost in usage units. */
export function isGoverned(call: ModuleScopeCall): boolean {
  const table = call.direct ? GOVERNED_FUNCTIONS : GOVERNED_METHODS;
  return (
    Object.hasOwn(table, call.module) &&
    (table[call.module] ?? []).includes(call.method)
  );
}
