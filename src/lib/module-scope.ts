import type { AnyJsAstNode, JsCallExpression } from "@biomejs/runtime/plugin";
import { fileRoot } from "./ast.ts";
import { classify } from "./classify.ts";
import { type ParsedDefine, pairs, parseDefine } from "./define.ts";
import type { SplitFinding } from "./split.ts";
import { fileComments, isTagged21 } from "./tags.ts";

// Code that runs only when it is called: functions, methods, constructors (on `new`),
// and getters and setters (when their property is used).
const FUNCTIONS = [
  "JS_FUNCTION_EXPRESSION",
  "JS_ARROW_FUNCTION_EXPRESSION",
  "JS_FUNCTION_DECLARATION",
  "JS_METHOD_OBJECT_MEMBER",
  "JS_METHOD_CLASS_MEMBER",
  "JS_CONSTRUCTOR_CLASS_MEMBER",
  "JS_GETTER_OBJECT_MEMBER",
  "JS_GETTER_CLASS_MEMBER",
  "JS_SETTER_OBJECT_MEMBER",
  "JS_SETTER_CLASS_MEMBER",
];

/**
 * True for the `define()` call whose module scope noApiCallInDefine checks: the file's
 * first, in a script that declares its `@NScriptType` (server or client: a client script
 * was refused the same way, unrunnable-entry-scripts.md, sixth round), or in a library
 * (no `@NScriptType`, and the `define` returns no entry point names: a file that returns
 * them but has no tag is a script whose tag is missing, requireScriptType's, and the type
 * is never inferred). A library's module scope runs when NetSuite creates the record of a
 * script that lists it as a dependency, directly or through another library, and the same
 * calls refuse that record under a 2.1 script (first, fourth and sixth rounds). Under a
 * 2.0 or 2.x script, or loaded lazily, they run fine, but libraries are reported anyway
 * (docs/adr/0016-minimal-reports-only-verified-unrunnable-files.md, "Libraries, as they
 * are normally loaded"). A file whose `@NScriptType` is invalid is left out; the tag is
 * read as NetSuite reads tags, in JSDoc blocks only, so a mention in a string or a line
 * comment leaves a library a library (apiversion-tag-in-library-body.md).
 *
 * The library test reads what this `define` returns (`inferredTypes`), not the file's
 * `library`, which reads an ES module's exports first when the file imports an `N/`
 * module. The two differ only for a file that is an ES module and also calls `define`
 * (test/fixtures/classification-es-and-define.js).
 */
export function isModuleScopeChecked(call: JsCallExpression): boolean {
  // Members are worked out when read, so the cheap test goes first.
  const file = classify(call);
  return (
    file.firstDefine &&
    (!!file.declaredType || (!file.tagged && !file.inferredTypes))
  );
}

/** True for code that does not run while the callback runs: a function, or a class field without `static`, which `new` sets. */
function deferred(node: AnyJsAstNode): boolean {
  if (FUNCTIONS.includes(node.kind)) return true;
  return (
    node.kind === "JS_PROPERTY_CLASS_MEMBER" &&
    !node.modifiers.some((m) => m.kind === "JS_STATIC_MODIFIER")
  );
}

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
  /** True when nothing around it or before it in the callback (`try`, a condition, a loop, a default in destructuring, an earlier `return` or `throw`) can keep it from running. */
  always: boolean;
}

// Statements and expressions inside which a call may not run, or runs caught.
const MAYBE = [
  "JS_TRY_STATEMENT",
  "JS_TRY_FINALLY_STATEMENT",
  "JS_IF_STATEMENT",
  "JS_FOR_STATEMENT",
  "JS_FOR_IN_STATEMENT",
  "JS_FOR_OF_STATEMENT",
  "JS_WHILE_STATEMENT",
  "JS_DO_WHILE_STATEMENT",
  "JS_SWITCH_STATEMENT",
  "JS_CONDITIONAL_EXPRESSION",
  "JS_LOGICAL_EXPRESSION",
  // A default in destructuring runs only when the value is `undefined`.
  "JS_OBJECT_BINDING_PATTERN_PROPERTY",
  "JS_OBJECT_BINDING_PATTERN_SHORTHAND_PROPERTY",
  "JS_ARRAY_BINDING_PATTERN_ELEMENT",
  "JS_OBJECT_ASSIGNMENT_PATTERN_PROPERTY",
  "JS_OBJECT_ASSIGNMENT_PATTERN_SHORTHAND_PROPERTY",
  "JS_ARRAY_ASSIGNMENT_PATTERN_ELEMENT",
];

/** True when `node` holds a `return` or `throw` outside the functions it declares. */
function mayExit(node: AnyJsAstNode): boolean {
  if (FUNCTIONS.includes(node.kind)) return false;
  if (
    node.kind === "JS_RETURN_STATEMENT" ||
    node.kind === "JS_THROW_STATEMENT"
  ) {
    return true;
  }
  return node.children().some(mayExit);
}

/**
 * Visits every node of a `define()` callback's body outside the functions it declares,
 * with `always` true when nothing can keep the node from running: it is not inside
 * `try`, a condition, a loop or a default in destructuring, and no earlier statement may
 * `return` or `throw`.
 */
function walkDefineBody(
  def: ParsedDefine,
  visit: (node: AnyJsAstNode, always: boolean) => void,
): void {
  const walk = (n: AnyJsAstNode, always: boolean): void => {
    if (deferred(n)) return;
    visit(n, always);
    let inside = always && !MAYBE.includes(n.kind);
    for (const child of n.children()) {
      walk(child, inside);
      if (inside && n.kind.endsWith("_LIST") && mayExit(child)) inside = false;
    }
  };
  if (def.body) walk(def.body, true);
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
  walkDefineBody(def, (n, always) => {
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
            always,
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
  });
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

// Ungoverned uses NetSuite refused while it ran a Suitelet's `define` callback at script
// record creation (SUITESCRIPT_API_UNAVAILABLE_IN_DEFINE, verified 2026.2:
// docs/verification/results/unrunnable-entry-scripts.md). `runtime.getCurrentScript()`
// and `search.createColumn()` were accepted, as was `error.create()` in a library (fifth
// round); the refused `log` calls are refusedUsesInDefine's.
const REFUSED_CALLS: Record<string, string[]> = {
  "N/format": ["format"],
  "N/runtime": ["getCurrentUser"],
  "N/search": ["create"],
};

/**
 * True for a call that makes a script unrunnable while its `define` callback runs (in
 * a library, a 2.1 script that lists it): a governed call (verified 2026.2 for seven
 * calls, one from each of seven modules, refused at script record creation:
 * unrunnable-entry-scripts.md) or one of the ungoverned calls above. Only when nothing
 * keeps it from running: inside `try` it was caught and the record was created.
 * It does not look at which `define()` call holds it: callers check that with
 * isModuleScopeChecked (the first `define` of a script with `@NScriptType`, server or
 * client, or of a library: ADR 0016, "Libraries, as they are normally loaded").
 */
export function isRefusedInDefine(call: ModuleScopeCall): boolean {
  if (!call.always) return false;
  return (
    isGoverned(call) ||
    (call.direct && (REFUSED_CALLS[call.module] ?? []).includes(call.method))
  );
}

/** A use that is not a module call (`runtime.envType`, `log.debug()`, `record.Type`), refused at script record creation. */
export interface RefusedUse {
  node: AnyJsAstNode;
  label: string;
}

/**
 * The `log` calls (through N/log or the global) and `runtime.envType` reads that
 * always run while a `define()` callback runs. NetSuite refused `runtime.envType`,
 * `log.debug` both ways, and `log.audit`, `log.error` and `log.emergency` at script
 * record creation (unrunnable-entry-scripts.md). A callback that declares its own `log`
 * is left alone. Also a `record.Type` read through N/record in a script tagged
 * `@NApiVersion 2.1`, or in a library: it refused a 2.1 record, and worked in a 2.x one,
 * which runs on SuiteScript 2.0, as does a library a 2.x script loads
 * (unrunnable-entry-scripts.md, fifth and sixth rounds). The other enums tested
 * (`search.Summary`, `search.Sort`, `format.Timezone`, `https.Method`,
 * `serverWidget.FieldType`) worked.
 */
export function refusedUsesInDefine(call: JsCallExpression): RefusedUse[] {
  const def = parseDefine(call);
  if (!def?.body) return [];
  const params = new Map<string, string | undefined>();
  for (const d of pairs(def)) if (d.param) params.set(d.param.text, d.name);
  const ownLog = [...bindings(def.body)].includes("log");
  const isModule = (name: string, module: string, global: boolean) =>
    params.has(name) ? params.get(name) === module : global && !ownLog;
  // A script's own tag picks its engine; a library runs on its loader's, so it is
  // reported whatever its tag (ADR 0016, libraries).
  const reportRecordType =
    !classify(call).declaredType || isTagged21(fileComments(fileRoot(call)));
  const found: RefusedUse[] = [];
  walkDefineBody(def, (n, always) => {
    if (always && n.kind === "JS_STATIC_MEMBER_EXPRESSION") {
      const [object, member] = n.children();
      if (object?.kind === "JS_IDENTIFIER_EXPRESSION" && member) {
        if (
          member.text === "envType" &&
          isModule(object.text, "N/runtime", false)
        ) {
          found.push({ label: `${object.text}.envType`, node: n });
        } else if (
          reportRecordType &&
          member.text === "Type" &&
          isModule(object.text, "N/record", false)
        ) {
          found.push({ label: `${object.text}.Type`, node: n });
        } else if (
          object.text === "log" &&
          isModule("log", "N/log", true) &&
          n.parent?.kind === "JS_CALL_EXPRESSION"
        ) {
          found.push({ label: `log.${member.text}()`, node: n.parent });
        }
      }
    }
  });
  return found;
}

/**
 * An API use while a `define()` callback runs: noModuleScopeApiCalls', or
 * noApiCallInDefine's when unrunnable.
 */
export interface ModuleScopeApiFinding extends SplitFinding {
  node: AnyJsAstNode;
  label: string;
}

/**
 * The governed calls and the uses refused while `call`'s `define` callback runs: the
 * module calls first, in source order, then the other refused uses. Unrunnable: a call
 * or use isRefusedInDefine or refusedUsesInDefine finds, in the `define` that
 * isModuleScopeChecked (the first `define` of a script with `@NScriptType`, or of a
 * library): NetSuite refuses the script record (unrunnable-entry-scripts.md). Not: a
 * governed call that may not run (inside `try`, a condition, a loop or after an early
 * `return`), in a second `define`, or in a file whose type is only implied; it still
 * fails when it runs. preferEntryPointInit reports the ungoverned calls left over.
 */
export function moduleScopeApiFindings(
  call: JsCallExpression,
): ModuleScopeApiFinding[] {
  const checked = isModuleScopeChecked(call);
  const found: ModuleScopeApiFinding[] = [];
  for (const c of moduleScopeCalls(call)) {
    const unrunnable = checked && isRefusedInDefine(c);
    if (unrunnable || isGoverned(c)) {
      found.push({ label: c.label, node: c.node, unrunnable });
    }
  }
  if (!checked) return found;
  for (const use of refusedUsesInDefine(call)) {
    found.push({ ...use, unrunnable: true });
  }
  return found;
}

/** The names bound anywhere below `node` (variables, functions, parameters). */
function* bindings(node: AnyJsAstNode | undefined): Generator<string> {
  if (!node) return;
  for (const child of node.children()) {
    if (child.kind === "JS_IDENTIFIER_BINDING") yield child.text;
    yield* bindings(child);
  }
}
