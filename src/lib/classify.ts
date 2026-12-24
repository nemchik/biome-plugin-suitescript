// What a file is, in the glossary's terms: a script or a library, its declared or
// inferred script type, and its side. Every rule asks here, so each question has one
// answer, and the file's answers are worked out once per file.
import type { AnyJsAstNode, JsCallExpression } from "@biomejs/runtime/plugin";
import { functionName, isFunction } from "./ast.ts";
import {
  esExportNames,
  hasModuleSyntax,
  moduleSource,
  readableExportNames,
} from "./biome-modules.ts";
import {
  defineCalls,
  hasOwnDefine,
  isDefineCall,
  parseDefine,
  parseNamedDefine,
} from "./define.ts";
import { knownReturnedNames, readableReturnedNames } from "./entry-points.ts";
import { perFile } from "./file.ts";
import { inferScriptType, typeByName } from "./inference.ts";
import { type ScriptSide, sideOf } from "./module-script-types.ts";
import { callArguments } from "./options.ts";
import type { ScriptType } from "./script-types.ts";
import { fileComments, findTag, rootItems } from "./tags.ts";

/**
 * What the file around a node is, and what the module around the node returns. The
 * file's answers depend only on its source; the module's on whether the node is in the
 * module NetSuite uses: the file's first `define()`, or, in a file with no `define`, an
 * ES module that declares its `@NScriptType` or is a `netSuiteEsModule`. Code in a later
 * `define` or outside any such module returns nothing and holds no entry point; it has
 * an inferred type or side only through the file's `declaredType`. Every member is
 * worked out when first read.
 */
export interface Classification {
  /**
   * The declared script type: the type a valid `@NScriptType` names, matched without
   * regard to case. Undefined when the tag is missing, empty or invalid:
   * requireScriptType or noUnsupportedScriptType reports those, and the rules fall
   * back to `inferredTypes`. The tag is read as NetSuite reads it, from JSDoc blocks
   * only (src/lib/tags.ts).
   */
  readonly declaredType: ScriptType | undefined;
  /**
   * `declaredType` when it is a server script type: the files the `minimal` rules
   * check when a failure was verified only for server scripts. A failure verified for
   * one server script type counts for all of them
   * (docs/adr/0016-minimal-reports-only-verified-unrunnable-files.md).
   */
  readonly declaredServerType: ScriptType | undefined;
  /** Whether the file has an `@NScriptType` tag, valid or not. */
  readonly tagged: boolean;
  /**
   * The script types the file's entry points imply, whatever its tag says: what the
   * file's first `define()` returns, and no later one, even when the first's names
   * cannot be read; in a file with no `define`, what an ES module exports when it
   * declares its `@NScriptType` or is a `netSuiteEsModule`.
   * NetSuite uses the first of two top-level `define` calls (noMultipleDefine,
   * docs/verification/results/unrunnable-entry-scripts.md); a first `define` that is
   * not a top-level statement (inside an `if`, say) is taken the same way, unverified.
   * Empty when the entry points are mixed; undefined when nothing distinctive is
   * returned that can be read statically: names that cannot be read hide only themselves
   * (knownReturnedNames).
   */
  readonly impliedTypes: ScriptType[] | undefined;
  /**
   * Whether the file is a library: it has no `@NScriptType` tag and its entry points
   * imply no script type (`impliedTypes`). A file that returns entry points but has
   * no tag is a script whose tag is missing, requireScriptType's.
   */
  readonly library: boolean;
  /**
   * Whether the file is an ES module that imports or re-exports an `N/` module and
   * has no `define` (`callsDefine`): the only untagged ES module that is SuiteScript, for
   * `impliedTypes`, `returnedNames` (so `inferredTypes` and `side`), `inSuiteScriptModule`
   * and the noInvalidEntryPoints rule (src/lib/entry-point-findings.ts). An ES module that declares
   * its `@NScriptType` is a script either way, and its exports are read the same. A file
   * that calls `define` is read by its first `define`, whatever ES syntax it also has.
   */
  readonly netSuiteEsModule: boolean;
  /**
   * Whether the node is the file's first `define()` call, the one NetSuite runs
   * (verified 2026.2: docs/verification/results/unrunnable-entry-scripts.md,
   * library-load-define-shapes.md). Nothing was verified about a later one, so the
   * `minimal` rules look only at the first. Nodes have no stable identity or position,
   * so the first is matched by its text and depth: a later `define` identical to the
   * first also matches, and has the same problems, so the file is unrunnable either way.
   * A rule that must not report it twice takes `functionsOutsideDefineCopies`.
   * The pages cover top-level `define` calls; a first one nested in a statement counts
   * as first too, unverified.
   */
  readonly firstDefine: boolean;
  /**
   * Whether the node is the function the file's first `define()` is given by its name
   * (`define([...], factory)`, parseNamedDefine). What that function returns is what the
   * module returns, so its code has the module's `returnedNames`, `inferredTypes` and
   * `side`. It is not `inSuiteScriptModule`.
   */
  readonly namedFactory: boolean;
  /**
   * Whether the file calls `define()` anywhere, so it is read by its first `define`, or has
   * a `define` of its own (hasOwnDefine). It is then read neither by a `define` nor by its
   * exports: with no `@NScriptType` tag, it counts as a library.
   */
  readonly callsDefine: boolean;
  /**
   * Whether the file is an ES module NetSuite reads, through the `define` its build
   * makes, by its imports and exports: it has no `define` (`callsDefine`), has a top-level
   * `import` or `export`, and declares its `@NScriptType` or is a `netSuiteEsModule`. Its
   * top-level statements are that `define`'s factory, its value imports the factory's
   * dependencies, and its runtime exports the entry points (#271). A file with neither
   * `define` nor ES syntax is not one: it has no module at all (requireDefineInScript).
   */
  readonly esScript: boolean;
  /**
   * `firstDefine` in a file with a `declaredType`: the `define` the `minimal` rules
   * check for a script (server or client) that declares its `@NScriptType`.
   */
  readonly scriptDefine: boolean;
  /**
   * `scriptDefine` in a file whose `declaredType` is a server script type: the
   * `define` the `minimal` rules check when a failure was verified only for server
   * scripts.
   */
  readonly serverScriptDefine: boolean;
  /**
   * Whether the node is inside an AMD `define([...], fn)`, or in an ES module with no
   * `define` that declares its `@NScriptType` or is a `netSuiteEsModule`. True in a later `define` too: its code is still SuiteScript
   * that may run, though NetSuite ignores what it returns.
   */
  readonly inSuiteScriptModule: boolean;
  /**
   * Whether the node is SuiteScript code: in a file that declares a script type, or
   * `inSuiteScriptModule`.
   */
  readonly isSuiteScript: boolean;
  /**
   * The names the module around the node returns: its `define()` callback, inline or a
   * `namedFactory`, when that is the file's first `define`, or the file's exports when it is an ES module with no
   * `define` that declares its `@NScriptType` or is a `netSuiteEsModule`.
   * Undefined in a later `define` (NetSuite uses only the first), outside any such
   * module, and when the names cannot be read statically. An assignment that may set more
   * names hides only those (readableReturnedNames).
   */
  readonly returnedNames: string[] | undefined;
  /**
   * The inferred script types of the module around the node, judged from
   * `returnedNames`. Undefined for a library, for names that cannot be read, and for a
   * node in a later `define` or outside any module. A `define` whose `returnedNames` are
   * undefined has none, though the names that can be read may give `impliedTypes`. Where
   * `impliedTypes` answers for the whole file, this answers for the node: code outside the
   * first `define` (top-level helpers, a later `define`) has none.
   */
  readonly inferredTypes: ScriptType[] | undefined;
  /**
   * The script types the node's code could run as: `declaredType` when there is one,
   * else `inferredTypes`.
   */
  readonly scriptTypes: ScriptType[] | undefined;
  /** Whether `scriptTypes` are client or server. Undefined when unknown or mixed. */
  readonly side: ScriptSide | undefined;
  /**
   * Whether a function named like an entry point may be one. False when the node is
   * outside the module NetSuite uses (top-level code next to `define`, a later
   * `define`), or when `returnedNames` are known and leave `name` out (a template's
   * unused stub, a commented-out entry in the returned object). True when the module's
   * names cannot be read.
   */
  mayBeEntryPoint(name: string): boolean;
}

/** `compute`, run once, on first call. */
function lazy<T>(compute: () => T): () => T {
  let done = false;
  let value: T;
  return () => {
    if (!done) {
      value = compute();
      done = true;
    }
    return value;
  };
}

/**
 * Whether an ES module imports or re-exports at least one `N/` module (so it is
 * SuiteScript). An `import type` or `export type` counts: it loads nothing, but names
 * NetSuite's types all the same.
 */
function namesNetSuiteModule(root: AnyJsAstNode): boolean {
  if (root.kind !== "JS_MODULE") return false;
  return rootItems(root).some((item) => {
    const name = moduleSource(item)?.name;
    return name === "N" || !!name?.startsWith("N/");
  });
}

/**
 * The first `define()` call of the file around a node, in source order, at any depth.
 * Undefined in a file with a `define` of its own (isDefineCall).
 */
export const findFirstDefine = (
  node: AnyJsAstNode,
): JsCallExpression | undefined => defineCalls(node)[0];

// What depends only on the file around a node, worked out once for the file.

const callsDefine = (node: AnyJsAstNode): boolean =>
  defineCalls(node).length > 0 || hasOwnDefine(node);

const scriptTypeTag = perFile((root) =>
  findTag(fileComments(root), "NScriptType"),
);

const declaredTypeOf = perFile((root) => {
  const value = scriptTypeTag(root)?.value;
  return value ? typeByName(value) : undefined;
});

const isNetSuiteEsModule = perFile(
  (root) => namesNetSuiteModule(root) && !callsDefine(root),
);

/**
 * Whether a file is read by its exports: no `define`, and a declared `@NScriptType` or an
 * `N/` import or re-export. `esScript` also needs a top-level `import` or `export`.
 */
const readByExports = perFile(
  (root) =>
    root.kind === "JS_MODULE" &&
    !callsDefine(root) &&
    (!!declaredTypeOf(root) || isNetSuiteEsModule(root)),
);

const isEsScript = perFile(
  (root) => readByExports(root) && hasModuleSyntax(root),
);

const exportNames = perFile(esExportNames);

/** The name of the first `define()`'s named factory, and the names it returns. */
const namedFactoryOf = perFile((root) => {
  const first = findFirstDefine(root);
  const def = first && parseNamedDefine(first);
  const name = def && functionName(def.callback);
  return name ? { name, returned: readableReturnedNames(def) } : undefined;
});

/** The names the first `define()`'s inline callback returns. */
const firstReturnedNames = perFile((root) => {
  const first = findFirstDefine(root);
  const def = first && parseDefine(first);
  return def && readableReturnedNames(def);
});

const impliedTypesOf = perFile((root) => {
  // `export *` can only add names: those that can be read still imply a type.
  if (readByExports(root))
    return inferScriptType(readableExportNames(root))?.types;
  // The first `define` only, as NetSuite uses it: a later one is not read even
  // when the first's names cannot be read or imply nothing.
  const first = findFirstDefine(root);
  const def = first && (parseDefine(first) ?? parseNamedDefine(first));
  return def && inferScriptType(knownReturnedNames(def))?.types;
});

/** Whether two `define()` calls are as deep and have the same first argument. */
const startAlike = (a: JsCallExpression, b: JsCallExpression): boolean =>
  callArguments(a)[0]?.text === callArguments(b)[0]?.text &&
  a.ancestors().length === b.ancestors().length;

/** Whether no later `define()` starts as the file's first does. */
const firstStartsAlone = perFile((root) => {
  const [first, ...later] = defineCalls(root);
  return !!first && !later.some((call) => startAlike(call, first));
});

/** Whether `node` is the file's first `define()` call, or a copy of it (`firstDefine`). */
function isFileFirstDefine(node: AnyJsAstNode): boolean {
  if (!isDefineCall(node)) return false;
  const [first, second] = defineCalls(node);
  if (!first || !second) return true;
  // The text of a `define` can be as long as the file, so it is read only to tell copies apart.
  return (
    startAlike(node, first) &&
    (firstStartsAlone(node) || first.text === node.text)
  );
}

/**
 * Whether `node` is the function that a declaration or a variable named `name` holds. No
 * other declaration in the file has a named factory's name, so the name identifies it.
 */
function isDeclaredAs(node: AnyJsAstNode, name: string): boolean {
  return (
    isFunction(node) &&
    (node.kind === "JS_FUNCTION_DECLARATION" ||
      node.parent?.parent?.kind === "JS_VARIABLE_DECLARATOR") &&
    functionName(node) === name
  );
}

/** Code outside the module NetSuite uses: no entry point of the file can be there. */
const OUTSIDE = Symbol("outside");

/**
 * The names the module NetSuite uses returns, when `node` is in it: the file's first
 * `define()` callback, inline or named, or the exports of an ES module NetSuite reads by
 * them. Undefined when they cannot be read statically, but an assignment that may set more
 * names hides only those (readableReturnedNames); OUTSIDE when `node` is in a later
 * `define` or in no such module.
 */
function moduleReturnedNames(
  node: AnyJsAstNode,
): string[] | undefined | typeof OUTSIDE {
  for (const candidate of [node, ...node.ancestors()]) {
    if (candidate.kind === "JS_CALL_EXPRESSION") {
      if (!parseDefine(candidate)) continue;
      return isFileFirstDefine(candidate) ? firstReturnedNames(node) : OUTSIDE;
    }
    if (!isFunction(candidate)) continue;
    const named = namedFactoryOf(node);
    if (named && isDeclaredAs(candidate, named.name)) return named.returned;
  }
  return readByExports(node) ? exportNames(node) : OUTSIDE;
}

/**
 * The names the module NetSuite uses returns, wherever in the file a node is: also for a
 * top-level function beside the `define`, which has no `returnedNames`. Undefined when they
 * cannot be read.
 */
export const fileReturnedNames = perFile((root) => {
  if (readByExports(root)) return exportNames(root);
  const named = namedFactoryOf(root);
  return named ? named.returned : firstReturnedNames(root);
});

/** What the file around `node` is, and what the module around `node` returns. */
export function classify(node: AnyJsAstNode): Classification {
  const moduleNames = lazy(() => moduleReturnedNames(node));
  const returnedNames = () => {
    const names = moduleNames();
    return names === OUTSIDE ? undefined : names;
  };
  const inferredTypes = lazy(() => {
    if (readByExports(node)) return impliedTypesOf(node);
    const names = returnedNames();
    return (names && inferScriptType(names))?.types;
  });
  const scriptTypes = lazy(() => {
    const declared = declaredTypeOf(node);
    return declared ? [declared] : inferredTypes();
  });
  const declaredServerType = () => {
    const declared = declaredTypeOf(node);
    return declared && sideOf([declared]) === "server" ? declared : undefined;
  };
  const inSuiteScriptModule = () =>
    node.ancestors().some((a) => {
      if (a.kind === "JS_CALL_EXPRESSION") return !!parseDefine(a);
      return a.kind === "JS_MODULE" && readByExports(node);
    });
  return {
    get callsDefine() {
      return callsDefine(node);
    },
    get declaredServerType() {
      return declaredServerType();
    },
    get declaredType() {
      return declaredTypeOf(node);
    },
    get esScript() {
      return isEsScript(node);
    },
    get firstDefine() {
      return isFileFirstDefine(node);
    },
    get impliedTypes() {
      return impliedTypesOf(node);
    },
    get inferredTypes() {
      return inferredTypes();
    },
    get inSuiteScriptModule() {
      return inSuiteScriptModule();
    },
    get isSuiteScript() {
      return !!declaredTypeOf(node) || inSuiteScriptModule();
    },
    get library() {
      return !scriptTypeTag(node) && !impliedTypesOf(node);
    },
    mayBeEntryPoint(name: string) {
      const names = moduleNames();
      if (names === OUTSIDE) return false;
      return !names || names.includes(name);
    },
    get namedFactory() {
      const named = namedFactoryOf(node);
      return !!named && isDeclaredAs(node, named.name);
    },
    get netSuiteEsModule() {
      return isNetSuiteEsModule(node);
    },
    get returnedNames() {
      return returnedNames();
    },
    get scriptDefine() {
      return isFileFirstDefine(node) && !!declaredTypeOf(node);
    },
    get scriptTypes() {
      return scriptTypes();
    },
    get serverScriptDefine() {
      return isFileFirstDefine(node) && !!declaredServerType();
    },
    get side() {
      const types = scriptTypes();
      return types && sideOf(types);
    },
    get tagged() {
      return !!scriptTypeTag(node);
    },
  };
}
