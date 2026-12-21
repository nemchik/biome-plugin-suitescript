// What a file is, in the glossary's terms: a script or a library, its declared or
// inferred script type, and its side. Every rule asks here, so each question has one
// answer, and the file's answers are worked out once per file.
import type {
  AnyJsAstNode,
  JsAstElement,
  JsAstToken,
} from "@biomejs/runtime/plugin";
import { descendants, fileRoot } from "./ast.ts";
import { dependencies, esExportNames } from "./biome-modules.ts";
import { isDefineCall, parseDefine } from "./define.ts";
import { amdReturnedNames } from "./entry-points.ts";
import { inferScriptType, typeByName } from "./inference.ts";
import { type ScriptSide, sideOf } from "./module-script-types.ts";
import type { ScriptType } from "./script-types.ts";
import { fileComments, findTag, isToken } from "./tags.ts";

/**
 * What the file around a node is, and what the module around the node returns. The
 * file's answers depend only on its source; the module's on the `define()` call or ES
 * module nearest the node, so a file with two `define` calls gives each its own.
 * Every member is worked out when first read.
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
   * The script types the file's entry points imply, whatever its tag says: what an
   * ES module that imports an `N/` module exports, else what the file's first
   * `define()` returns, which is what NetSuite uses (noMultipleDefine,
   * docs/verification/results/unrunnable-entry-scripts.md). Empty when the entry
   * points are mixed; undefined when nothing distinctive is returned, or the names
   * cannot be read statically.
   */
  readonly impliedTypes: ScriptType[] | undefined;
  /**
   * Whether the file is a library: it has no `@NScriptType` tag and its entry points
   * imply no script type (`impliedTypes`). A file that returns entry points but has
   * no tag is a script whose tag is missing, requireScriptType's.
   */
  readonly library: boolean;
  /**
   * Whether the file is an ES module that imports an `N/` module: what makes an ES
   * module with no `@NScriptType` SuiteScript for `impliedTypes`,
   * `inSuiteScriptModule` and entryPoints.
   */
  readonly netSuiteEsModule: boolean;
  /**
   * Whether the node is the file's first `define()` call, the one NetSuite runs
   * (verified 2026.2: docs/verification/results/unrunnable-entry-scripts.md,
   * library-load-define-shapes.md). Nothing was verified about a later one, so the
   * `minimal` rules look only at the first. Nodes have no stable identity, so the
   * first is matched by its text and depth: a later `define` identical to the first
   * also matches, and has the same problems, so the file is unrunnable either way.
   */
  readonly firstDefine: boolean;
  /**
   * Whether the node is inside an AMD `define([...], fn)`, or in a file that is
   * `netSuiteEsModule`.
   */
  readonly inSuiteScriptModule: boolean;
  /**
   * The names the module around the node returns (its `define()` callback) or exports
   * (an ES module, whether or not it imports an `N/` module). Undefined when there is
   * no module or the names cannot be read statically.
   */
  readonly returnedNames: string[] | undefined;
  /**
   * The inferred script types of the module around the node, judged from
   * `returnedNames`. Undefined for a library and for names that cannot be read.
   * Unlike `impliedTypes`, an ES module counts here even when it imports no `N/`
   * module.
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
   * Whether a function named like an entry point may be one: false only when
   * `returnedNames` are known and leave `name` out (a template's unused stub, a
   * commented-out entry in the returned object).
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

/** Whether an ES module imports at least one `N/` module (so it is SuiteScript). */
function importsNetSuite(root: AnyJsAstNode): boolean {
  if (root.kind !== "JS_MODULE") return false;
  const items =
    root
      .children()
      .find((c) => c.kind === "JS_MODULE_ITEM_LIST")
      ?.children() ?? [];
  return items.some((item) =>
    dependencies(item).some((d) => d.name === "N" || d.name?.startsWith("N/")),
  );
}

/** What depends only on the file's source. */
interface FileFacts {
  source: string;
  declaredType: () => ScriptType | undefined;
  tagged: () => boolean;
  netSuiteEsModule: () => boolean;
  firstDefine: () => AnyJsAstNode | undefined;
  impliedTypes: () => ScriptType[] | undefined;
}

function fileFacts(root: AnyJsAstNode, source: string): FileFacts {
  const mentionsScriptType = /@NScriptType/i.test(source);
  const tag = lazy(() =>
    mentionsScriptType ? findTag(fileComments(root), "NScriptType") : undefined,
  );
  const netSuiteEsModule = lazy(() => importsNetSuite(root));
  const firstDefine = lazy(() => {
    for (const n of descendants(root)) if (isDefineCall(n)) return n;
    return undefined;
  });
  return {
    declaredType: lazy(() => {
      const value = tag()?.value;
      return value ? typeByName(value) : undefined;
    }),
    firstDefine,
    impliedTypes: lazy(() => {
      if (netSuiteEsModule()) {
        const inferred = inferScriptType(esExportNames(root));
        if (inferred) return inferred.types;
      }
      const first = firstDefine();
      const def = first && parseDefine(first);
      const names = def && amdReturnedNames(def);
      return (names && inferScriptType(names))?.types;
    }),
    netSuiteEsModule,
    source,
    tagged: () => !!tag(),
  };
}

// Nodes have no stable identity, so the last file's answers are kept by its source:
// the rules ask once per node, and reading the comments walks every token.
let lastFile: FileFacts | undefined;

function factsOf(root: AnyJsAstNode): FileFacts {
  const source = fileSource(root);
  if (lastFile?.source !== source) lastFile = fileFacts(root, source);
  return lastFile;
}

/** The names the `define()` callback or ES module nearest `node` returns. */
function moduleReturnedNames(node: AnyJsAstNode): string[] | undefined {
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

/** What the file around `node` is, and what the module around `node` returns. */
export function classify(node: AnyJsAstNode): Classification {
  const root = fileRoot(node);
  const file = lazy(() => factsOf(root));
  const returnedNames = lazy(() => moduleReturnedNames(node));
  const inferredTypes = lazy(() => {
    const names = returnedNames();
    return (names && inferScriptType(names))?.types;
  });
  const scriptTypes = lazy(() => {
    const declared = file().declaredType();
    return declared ? [declared] : inferredTypes();
  });
  return {
    get declaredServerType() {
      const declared = file().declaredType();
      return declared && sideOf([declared]) === "server" ? declared : undefined;
    },
    get declaredType() {
      return file().declaredType();
    },
    get firstDefine() {
      if (!isDefineCall(node)) return false;
      const first = file().firstDefine();
      return (
        !!first &&
        first.text === node.text &&
        first.ancestors().length === node.ancestors().length
      );
    },
    get impliedTypes() {
      return file().impliedTypes();
    },
    get inferredTypes() {
      return inferredTypes();
    },
    get inSuiteScriptModule() {
      return node.ancestors().some((a) => {
        if (a.kind === "JS_CALL_EXPRESSION") return !!parseDefine(a);
        return a.kind === "JS_MODULE" && file().netSuiteEsModule();
      });
    },
    get library() {
      return !file().tagged() && !file().impliedTypes();
    },
    mayBeEntryPoint(name: string) {
      const names = returnedNames();
      return !names || names.includes(name);
    },
    get netSuiteEsModule() {
      return file().netSuiteEsModule();
    },
    get returnedNames() {
      return returnedNames();
    },
    get scriptTypes() {
      return scriptTypes();
    },
    get side() {
      const types = scriptTypes();
      return types && sideOf(types);
    },
    get tagged() {
      return file().tagged();
    },
  };
}
