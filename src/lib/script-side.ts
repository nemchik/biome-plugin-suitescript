// Biome-side helpers that classify the module around a node by its script type:
// the declared `@NScriptType` when there is a valid one, else the inferred type.
import type {
  AnyJsAstNode,
  JsAstElement,
  JsAstToken,
} from "@biomejs/runtime/plugin";
import { esExportNames } from "./biome-modules.ts";
import { isDefineCall, parseDefine } from "./define.ts";
import { amdReturnedNames } from "./entry-points.ts";
import { inferScriptType, typeByName } from "./inference.ts";
import { type ScriptSide, sideOf } from "./module-script-types.ts";
import { unquote } from "./options.ts";
import type { ScriptType } from "./script-types.ts";
import { fileComments, findTag, isToken } from "./tags.ts";

/** The file root above `node`, or `node` itself when it is the root. */
export function fileRoot(node: AnyJsAstNode): AnyJsAstNode {
  return node.ancestors().at(-1) ?? node;
}

/** The first or last token below `element`, skipping empty nodes such as an empty directive list. */
function edgeToken(
  element: JsAstElement,
  last: boolean,
): JsAstToken | undefined {
  if (isToken(element)) return element;
  const children = [...element.childrenWithTokens()];
  if (last) children.reverse();
  for (const child of children) {
    const token = edgeToken(child, last);
    if (token) return token;
  }
  return undefined;
}

/**
 * The file's whole source, comments included: a node's text leaves out the
 * comments before its first token and around its last (end-of-file) token.
 */
function fileSource(root: AnyJsAstNode): string {
  const first = edgeToken(root, false);
  const last = edgeToken(root, true);
  const text = (pieces: readonly { text: string }[] | undefined) =>
    pieces?.map((p) => p.text).join("") ?? "";
  return `${text(first?.leadingComments())}${root.text}${text(last?.leadingComments())}${text(last?.trailingComments())}`;
}

// Nodes have no stable identity, so the last file's answer is kept by its source:
// the rules ask once per node, and reading the comments walks every token.
let lastFile: { source: string; type: ScriptType | undefined } | undefined;

/**
 * The script type the file declares with a valid `@NScriptType` (matched without
 * regard to case). Undefined when the tag is missing, empty or invalid:
 * requireScriptType or noUnsupportedScriptType reports those, and the rules fall back
 * to inference.
 */
export function declaredType(node: AnyJsAstNode): ScriptType | undefined {
  const root = fileRoot(node);
  const source = fileSource(root);
  if (!/@NScriptType/i.test(source)) return undefined;
  if (lastFile?.source !== source) {
    const value = findTag(fileComments(root), "NScriptType")?.value;
    lastFile = { source, type: value ? typeByName(value) : undefined };
  }
  return lastFile.type;
}

/**
 * The script type the file declares, when it is a server script type: the files the
 * `minimal` rules check when a failure was verified only for server scripts. A failure
 * verified for one server script type counts for all of them
 * (docs/adr/0016-minimal-reports-only-verified-unrunnable-files.md).
 */
export function declaredServerType(node: AnyJsAstNode): ScriptType | undefined {
  const declared = declaredType(node);
  return declared && sideOf([declared]) === "server" ? declared : undefined;
}

/**
 * Script types the module containing `node` (a define() call or an ES module)
 * could be, judged from the entry points it returns. Undefined for libraries
 * and for entry points that cannot be analysed.
 */
export function inferredTypes(node: AnyJsAstNode): ScriptType[] | undefined {
  const names = returnedNames(node);
  return (names && inferScriptType(names))?.types;
}

/**
 * Names the module containing `node` returns (a define() callback) or exports
 * (an ES module). Undefined when there is no module or the names cannot be
 * determined statically.
 */
export function returnedNames(node: AnyJsAstNode): string[] | undefined {
  for (const candidate of [node, ...node.ancestors()]) {
    if (candidate.kind === "JS_CALL_EXPRESSION") {
      const def = parseDefine(candidate);
      if (!def) continue;
      return amdReturnedNames(def);
    }
    if (candidate.kind === "JS_MODULE") return esExportNames(candidate);
  }
  return undefined;
}

/**
 * Whether a function named like an entry point may be one: false only when the
 * module's returned names are known and leave `name` out (a template's unused
 * stub, a commented-out entry in the returned object).
 */
export function mayBeEntryPoint(node: AnyJsAstNode, name: string): boolean {
  const names = returnedNames(node);
  return !names || names.includes(name);
}

/**
 * The script types the file around `node` could be: the declared type when there
 * is one, else `inferredTypes`. Undefined when neither says.
 */
export function scriptTypes(node: AnyJsAstNode): ScriptType[] | undefined {
  const declared = declaredType(node);
  return declared ? [declared] : inferredTypes(node);
}

/** Whether that module is a client or server script. Undefined when unknown or mixed. */
export function scriptSide(node: AnyJsAstNode): ScriptSide | undefined {
  const types = scriptTypes(node);
  return types && sideOf(types);
}

const FUNCTION_KINDS = [
  "JS_FUNCTION_DECLARATION",
  "JS_FUNCTION_EXPRESSION",
  "JS_ARROW_FUNCTION_EXPRESSION",
  "JS_METHOD_OBJECT_MEMBER",
];

/** The name a function is bound to: its declaration, variable, object key or `o.name =` target. */
export function functionName(fn: AnyJsAstNode): string | undefined {
  if (fn.kind === "JS_FUNCTION_DECLARATION")
    return fn.children().find((c) => c.kind === "JS_IDENTIFIER_BINDING")?.text;
  if (fn.kind === "JS_METHOD_OBJECT_MEMBER") {
    const name = fn.children()[0]?.text;
    return name ? unquote(name) : undefined;
  }
  const parent = fn.parent;
  if (parent?.kind === "JS_PROPERTY_OBJECT_MEMBER") {
    const name = parent.children()[0]?.text;
    return name ? unquote(name) : undefined;
  }
  if (parent?.kind === "JS_INITIALIZER_CLAUSE")
    return parent.parent
      ?.children()
      .find((c) => c.kind === "JS_IDENTIFIER_BINDING")?.text;
  if (parent?.kind === "JS_ASSIGNMENT_EXPRESSION") {
    const target = parent.children()[0];
    if (target?.kind === "JS_STATIC_MEMBER_ASSIGNMENT")
      return target.children()[1]?.text;
  }
  return undefined;
}

/** Names of the functions enclosing `node`, innermost first. */
export function enclosingFunctionNames(node: AnyJsAstNode): string[] {
  return node
    .ancestors()
    .filter((a) => FUNCTION_KINDS.includes(a.kind))
    .map(functionName)
    .filter((n): n is string => !!n);
}

export function isFunction(node: AnyJsAstNode): boolean {
  return FUNCTION_KINDS.includes(node.kind);
}

/** Every node below `node`, depth first. */
export function* descendants(node: AnyJsAstNode): Generator<AnyJsAstNode> {
  for (const child of node.children()) {
    yield child;
    yield* descendants(child);
  }
}

/**
 * True when `call` is the file's first `define()` call. NetSuite runs the first
 * (verified 2026.2: docs/verification/results/unrunnable-entry-scripts.md,
 * library-load-define-shapes.md), and nothing was verified about a later one, so the
 * `minimal` rules look only at the first. Nodes have no stable identity, so the
 * first is matched by its text and depth: a later `define` identical to the first
 * also matches, and has the same problems, so the file is unrunnable either way.
 */
export function isFirstDefine(call: AnyJsAstNode): boolean {
  if (!isDefineCall(call)) return false;
  for (const n of descendants(fileRoot(call))) {
    if (isDefineCall(n)) {
      return (
        n.text === call.text && n.ancestors().length === call.ancestors().length
      );
    }
  }
  return false;
}

/**
 * True for the file's first `define()` call, which NetSuite runs, in a script
 * that declares a server `@NScriptType`: what the `minimal` rules check when a failure
 * was verified only for server scripts. A failure verified for one server script type
 * counts for all (docs/adr/0016-minimal-reports-only-verified-unrunnable-files.md).
 */
export function isServerScriptDefine(call: AnyJsAstNode): boolean {
  return isFirstDefine(call) && !!declaredServerType(call);
}

/**
 * True for the file's first `define()` call in a script that declares any valid
 * `@NScriptType`, client included: what the `minimal` rules check for a failure at
 * script record creation, where a client script was refused the same way as a server
 * script (docs/verification/results/client-recalc-entry-point.md,
 * unrunnable-entry-scripts.md; ADR 0016).
 */
export function isScriptDefine(call: AnyJsAstNode): boolean {
  return isFirstDefine(call) && !!declaredType(call);
}

/**
 * True for the `define()` call whose module scope noApiCallInDefine checks: the file's
 * first, in a script that declares its `@NScriptType` (server or client: a client script
 * was refused the same way, unrunnable-entry-scripts.md, sixth round), or in a library
 * (no `@NScriptType`, no returned entry point names: a file that returns them but has no
 * tag is a script whose tag is missing, requireScriptType's, and the type is never
 * inferred). A library's module scope runs when NetSuite creates the record of a script
 * that lists it as a dependency, directly or through another library, and the same calls
 * refuse that record under a 2.1 script (first, fourth and sixth rounds). Under a 2.0 or
 * 2.x script, or loaded lazily, they run fine, but libraries are reported anyway
 * (docs/adr/0016-minimal-reports-only-verified-unrunnable-files.md, "Libraries, as they
 * are normally loaded"). A file whose `@NScriptType` is invalid is left out; the tag is
 * read as NetSuite reads tags, in JSDoc blocks only, so a mention in a string or a line
 * comment leaves a library a library (apiversion-tag-in-library-body.md).
 */
export function isModuleScopeChecked(call: AnyJsAstNode): boolean {
  if (!isFirstDefine(call)) return false;
  if (declaredType(call)) return true;
  if (findTag(fileComments(fileRoot(call)), "NScriptType")) return false;
  return !inferredTypes(call);
}
