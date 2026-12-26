import { type AnyJsAstNode, nodeKinds } from "@biomejs/runtime/plugin";
import {
  calledName,
  fileRoot,
  isAnyFunction,
  oneLine,
  withoutPromise,
} from "./ast.ts";
import { declarationKind, declaresGlobal } from "./bindings.ts";
import { moduleSource } from "./biome-modules.ts";
import { classify } from "./classify.ts";
import { pairs, parseDefine } from "./define.ts";
import { perNode } from "./file.ts";
import { stringValue } from "./options.ts";
import { parametersOf } from "./parameters.ts";
import type { SplitFinding } from "./split.ts";
import { fileComments, isTagged21, rootItems } from "./tags.ts";

/**
 * True for the `define()` call whose module scope noRefusedModuleScopeCalls checks: the
 * file's first, in a script that declares its `@NScriptType` (server or client: a client script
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
 * A file that also has ES `import` or `export` syntax is read by this `define` too
 * (test/fixtures/classification-es-and-define.js). For an ES module with no `define`,
 * NetSuite runs the `define` its build makes, whose factory holds every top-level
 * statement (swc 1.16.31 and tsc, #271), so `node` is then the module's root: checked
 * when it is an `esScript` that declares its `@NScriptType` or is a library.
 */
export function isModuleScopeChecked(node: AnyJsAstNode): boolean {
  if (node.kind === "JS_CALL_EXPRESSION" && calledName(node) !== "define")
    return false;
  const file = classify(node);
  if (node.kind === "JS_MODULE") {
    return file.esScript && (!!file.declaredType || file.library);
  }
  return file.scriptDefine || (file.firstDefine && file.library);
}

/**
 * The code NetSuite runs while a module loads, and the modules its names hold: a
 * `define()` callback's body and its parameters, or an ES module's top-level
 * statements and its value imports.
 */
interface Factory {
  body: AnyJsAstNode;
  /**
   * A name bound to a whole module (a `define` parameter, a namespace import), and the
   * module. A default import's name is bound to `undefined`: what it holds depends on
   * the build's interop setting, which was not verified, so calls through it are not
   * read as module calls.
   */
  moduleNames: Map<string, string | undefined>;
  /** A name bound by a named import, and the module member it reads. */
  namedImports: Map<string, { module: string; member: string }>;
}

// The nodes with a scope of their own. A module's is left out: its imports are the names
// a scope can hide.
const SCOPES = [
  "JS_FUNCTION_BODY",
  "JS_BLOCK_STATEMENT",
  "JS_FOR_STATEMENT",
  "JS_FOR_IN_STATEMENT",
  "JS_FOR_OF_STATEMENT",
  "JS_SWITCH_STATEMENT",
  "JS_CATCH_CLAUSE",
  "JS_CLASS_EXPRESSION",
  "JS_STATIC_INITIALIZATION_BLOCK_CLASS_MEMBER",
  "TS_MODULE_BLOCK",
];

// A parameter outside a function's own: a type's or an overload's, which no code sees.
const SIGNATURES = [
  "JS_FORMAL_PARAMETER",
  "JS_REST_PARAMETER",
  "TS_INDEX_SIGNATURE_PARAMETER",
];

const ASSIGNMENTS = nodeKinds(
  "JS_COMPUTED_MEMBER_ASSIGNMENT",
  "JS_IDENTIFIER_ASSIGNMENT",
  "JS_STATIC_MEMBER_ASSIGNMENT",
);

/**
 * Whether `declaration` only names a value from outside the file (declaresGlobal), so it
 * hides nothing. Not when the file assigns to `name` anywhere, also inside a function or as a
 * property (`globalThis.log = ...`): then nothing says which value the name holds. That a
 * file-level `var log;` keeps NetSuite's `log` is JavaScript's rule for a script, unverified on
 * NetSuite. If NetSuite wraps the file in a function, `log` is undefined there, and a call of
 * it throws while the callback runs all the same.
 */
const namesOutside = (declaration: AnyJsAstNode, name: string): boolean =>
  declaresGlobal(declaration) &&
  !fileRoot(declaration)
    .descendants(ASSIGNMENTS)
    .some((n) => {
      if (n.kind === "JS_STATIC_MEMBER_ASSIGNMENT")
        return n.member?.text === name;
      if (n.kind === "JS_COMPUTED_MEMBER_ASSIGNMENT")
        return stringValue(n.member) === name;
      return n.text === name;
    });

/**
 * The names declared in `scope` itself, which hide an import or a `define` parameter
 * of that name in all of it: not those of a scope inside it, except a `var`, which is
 * hoisted, a function declaration, which sloppy mode can hoist too, and a namespace's
 * names, which another block of the same namespace can read. A function's parameters and
 * locals are never the scope's, nor are a type signature's parameters, nor a name that only
 * declares a value from outside the file (namesOutside). It reads the syntax
 * alone, since the rules that use it query without the semantic model. Given a formal or
 * rest parameter, it returns the names the parameter binds.
 */
function declaredNames(scope: AnyJsAstNode): Set<string> {
  const names = new Set<string>();
  const left = [{ inScope: true, node: scope }];
  for (let next = left.pop(); next; next = left.pop()) {
    const { inScope, node } = next;
    for (const child of node.children()) {
      if (child.kind === "JS_IDENTIFIER_BINDING") {
        if (inScope && !namesOutside(child, child.text)) names.add(child.text);
      } else if (isAnyFunction(child)) {
        if (child.kind.endsWith("_DECLARATION")) {
          for (const c of child.children()) {
            if (c.kind === "JS_IDENTIFIER_BINDING") names.add(c.text);
          }
        }
      } else if (
        !SIGNATURES.includes(child.kind) &&
        // A static block keeps even its `var`s to itself.
        child.kind !== "JS_STATIC_INITIALIZATION_BLOCK_CLASS_MEMBER"
      ) {
        // `namespace log {}` declares `log`, and so does `namespace log.inner {}`.
        if (inScope && child.kind === "TS_MODULE_DECLARATION") {
          let { name }: { name: AnyJsAstNode | undefined } = child;
          while (name?.kind === "TS_QUALIFIED_MODULE_NAME") name = name.left;
          if (name && !namesOutside(child, name.text)) names.add(name.text);
        }
        const isVar =
          (child.kind === "JS_VARIABLE_DECLARATION" ||
            child.kind === "JS_FOR_VARIABLE_DECLARATION") &&
          child.kindToken === "var";
        const isInner =
          SCOPES.includes(child.kind) && child.kind !== "TS_MODULE_BLOCK";
        left.push({ inScope: isVar || (inScope && !isInner), node: child });
      }
    }
  }
  return names;
}

/** The names a function binds for its own code: its parameters, and its own name. */
function functionNames(fn: AnyJsAstNode): string[] {
  return [...fn.children(), ...parametersOf(fn)].flatMap((c) =>
    c.kind === "JS_IDENTIFIER_BINDING"
      ? [c.text]
      : c.kind === "JS_FORMAL_PARAMETER" || c.kind === "JS_REST_PARAMETER"
        ? [...declaredNames(c)]
        : [],
  );
}

/**
 * True when `name` is not the global for a factory's `body`: its own function, or a scope
 * around the `define`, declares it or assigns to it. An assignment there counts wherever
 * it stands, since the callback can run after it. One inside another function does not,
 * except of a name the file declares as a global (namesOutside).
 */
function isOwnName(body: AnyJsAstNode, name: string): boolean {
  if (declaredNames(body).has(name)) return true;
  return body.ancestors().some((a) => {
    if (isAnyFunction(a)) return functionNames(a).includes(name);
    const isRoot = !a.parent;
    if (!isRoot && !SCOPES.includes(a.kind)) return false;
    if (declaredNames(a).has(name)) return true;
    // A block's assignments are found with those of the function or file around it.
    return (
      (isRoot || a.kind === "JS_FUNCTION_BODY") &&
      walkLoading(a, () => {}).has(name)
    );
  });
}

/** The factory of a `define()` call, or of an ES module NetSuite reads (`esScript`). */
function factoryOf(node: AnyJsAstNode): Factory | undefined {
  const moduleNames = new Map<string, string | undefined>();
  const namedImports = new Map<string, { module: string; member: string }>();
  if (node.kind === "JS_MODULE") {
    if (!classify(node).esScript) return undefined;
    for (const item of rootItems(node)) {
      const source = item.kind === "JS_IMPORT" ? moduleSource(item) : undefined;
      if (!source || source.typeOnly) continue;
      for (const b of source.namespace) moduleNames.set(b.text, source.name);
      for (const b of source.defaultImport) moduleNames.set(b.text, undefined);
      for (const n of source.named) {
        namedImports.set(n.binding.text, {
          member: n.member,
          module: source.name,
        });
      }
    }
    return { body: node, moduleNames, namedImports };
  }
  if (node.kind !== "JS_CALL_EXPRESSION") return undefined;
  const def = parseDefine(node);
  if (!def?.body) return undefined;
  for (const d of pairs(def)) {
    if (d.param) moduleNames.set(d.param.text, d.name);
  }
  return { body: def.body, moduleNames, namedImports };
}

/** Whether a module's calls are API calls the rules check: an `N/` module other than N/log and N/util, which are also globals (C-001). */
const isApiModule = (name: string | undefined): name is string =>
  !!name?.startsWith("N/") && name !== "N/log" && name !== "N/util";

/** True for code that does not run while the callback runs: a function, or a class field without `static`, which `new` sets. */
function deferred(node: AnyJsAstNode): boolean {
  if (isAnyFunction(node)) return true;
  return (
    node.kind === "JS_PROPERTY_CLASS_MEMBER" &&
    !node.modifiers.some((m) => m.kind === "JS_STATIC_MODIFIER")
  );
}

/** A call that runs while the `define()` callback runs, on an `N/` module. */
export interface ModuleScopeCall {
  node: AnyJsAstNode;
  /** What a message names: the callee on one line (`search.lookupFields.promise`), or for a chained method `getRange() on an N/search object`. */
  label: string;
  /** The module the call chain starts from, for example `N/search`. */
  module: string;
  /** The method called, without `.promise`: `lookupFields`. */
  method: string;
  /** True for `search.load()`, false for a method on what a module call returned (`search.create().run()`). */
  direct: boolean;
  /** True when nothing around it or before it in the callback (`try`, a condition, a loop, an optional chain, an earlier `return`, ...: walkLoading) can keep it from running. */
  always: boolean;
  /** True for a `runtime.getCurrentScript()` whose `getParameter()` is `onScript` and always runs too (known once the whole callback is read). */
  parameterRead: boolean;
  /** True for a `getParameter()` right on what `runtime.getCurrentScript()` gave, chained or through a `const`, in a file that `mayRunAs21`. */
  onScript: boolean;
}

/**
 * A scope and the `const`s of its own that hold what a `runtime.getCurrentScript()` call gave.
 * Each names the scope around it, so that a scope does not copy what the others hold.
 */
interface ScriptScope {
  around: ScriptScope | undefined;
  declared: ReadonlySet<string>;
  held: Map<string, ModuleScopeCall>;
}

/** The `getCurrentScript()` call that the `const` called `name` holds, read in `scope`. */
function heldScript(
  scope: ScriptScope,
  name: string,
): ModuleScopeCall | undefined {
  for (let s: ScriptScope | undefined = scope; s; s = s.around) {
    const script = s.held.get(name);
    if (script || s.declared.has(name)) return script;
  }
  return undefined;
}

// Statements and expressions inside which a call may not run, runs caught, or may not be the module's.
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
  // It runs, but a name in it may be a property of the object and not the module.
  "JS_WITH_STATEMENT",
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

/** The links that mayStopAfterFirst follows down a call chain, each the first child of the next. */
const CHAIN_LINKS = [
  "JS_CALL_EXPRESSION",
  "JS_COMPUTED_MEMBER_EXPRESSION",
  "JS_STATIC_MEMBER_EXPRESSION",
  "TS_NON_NULL_ASSERTION_EXPRESSION",
];

/**
 * Whether only the first part of `node` is sure to run: the object of an optional chain, whose
 * arguments and computed keys after a `?.` may not (`lib.hook?.on(...)`), or the left side of
 * `??=`, `||=` and `&&=`.
 */
function mayStopAfterFirst(node: AnyJsAstNode): boolean {
  if (node.kind === "JS_ASSIGNMENT_EXPRESSION")
    return ["&&=", "??=", "||="].includes(node.operatorToken ?? "");
  if (
    node.kind !== "JS_CALL_EXPRESSION" &&
    node.kind !== "JS_COMPUTED_MEMBER_EXPRESSION"
  )
    return false;
  let link: AnyJsAstNode | undefined = node;
  while (link) {
    switch (link.kind) {
      case "JS_CALL_EXPRESSION":
        if (link.optionalChainToken) return true;
        link = link.callee;
        break;
      case "JS_COMPUTED_MEMBER_EXPRESSION":
        if (link.optionalChainToken) return true;
        link = link.object;
        break;
      case "JS_STATIC_MEMBER_EXPRESSION":
        if (link.operatorToken === "?.") return true;
        link = link.object;
        break;
      case "TS_NON_NULL_ASSERTION_EXPRESSION":
        link = link.expression;
        break;
      default:
        return false;
    }
  }
  return false;
}

/**
 * Whether a call of `fn` cannot throw what its body throws: an `async` function gives a
 * rejected promise, and a generator does not run its body. What NetSuite does with such a
 * `define` callback is unverified.
 */
const isAsyncOrGenerator = (fn: AnyJsAstNode | undefined): boolean =>
  (fn?.kind === "JS_ARROW_FUNCTION_EXPRESSION" && !!fn.asyncToken) ||
  (fn?.kind === "JS_FUNCTION_EXPRESSION" && !!(fn.asyncToken || fn.starToken));

/**
 * True when `node` holds a `return`, a `throw` or a `break` to a label around `node`,
 * outside the functions it declares. Any other `break`, and every `continue`, stays in a loop
 * or a `switch`. A loop, for the reason `descendants` is one.
 */
export function mayExit(node: AnyJsAstNode): boolean {
  const left = [node];
  // By name: a label cannot stand inside a statement with the same one.
  const labels = new Set<string>();
  const breaks: string[] = [];
  for (let next = left.pop(); next; next = left.pop()) {
    if (isAnyFunction(next)) continue;
    if (next.kind === "JS_LABELED_STATEMENT" && next.label)
      labels.add(next.label.text);
    if (next.kind === "JS_BREAK_STATEMENT" && next.label)
      breaks.push(next.label.text);
    if (
      next.kind === "JS_RETURN_STATEMENT" ||
      next.kind === "JS_THROW_STATEMENT"
    ) {
      return true;
    }
    for (const child of next.children()) left.push(child);
  }
  return breaks.some((label) => !labels.has(label));
}

/**
 * Visits every node of `body` (a factory's, or the code around a `define`) outside the
 * functions it declares, with `always` true when nothing can keep the node from running:
 * it is not inside `try`, a condition, a loop, a `with`, a default in destructuring or an `async` or
 * generator callback, nor after the first part of what mayStopAfterFirst, and no earlier
 * statement mayExit. `hidden` tells whether a name is not the import, the parameter or
 * the global there: a scope around the node declares it (a `define` callback's own
 * included but not an ES module's), or an earlier line assigns to it, even one that may
 * not run. An assignment inside a function is not seen. `scope` is the node's, and `visit`
 * fills what it holds. Returns every name assigned to.
 */
function walkLoading(
  body: AnyJsAstNode,
  visit: (
    node: AnyJsAstNode,
    always: boolean,
    hidden: (name: string) => boolean,
    scope: ScriptScope,
  ) => void,
): ReadonlySet<string> {
  const assigned = new Set<string>();
  const left: {
    n: AnyJsAstNode;
    always: boolean;
    outer: ReadonlySet<string>;
    scope: ScriptScope;
    /** Whether `n` is in a chain read to its start already, which has no `?.`. */
    unbroken: boolean;
  }[] = [
    {
      always: !isAsyncOrGenerator(body.parent),
      n: body,
      outer: new Set(),
      scope: { around: undefined, declared: new Set(), held: new Map() },
      unbroken: false,
    },
  ];
  for (let next = left.pop(); next; next = left.pop()) {
    const { always, n, outer, scope, unbroken } = next;
    if (deferred(n)) continue;
    if (n.kind === "JS_IDENTIFIER_ASSIGNMENT" && !outer.has(n.text)) {
      assigned.add(n.text);
    }
    visit(n, always, (name) => outer.has(name) || assigned.has(name), scope);
    let hidden = outer;
    let inner = scope;
    if (SCOPES.includes(n.kind)) {
      const declared = declaredNames(n);
      hidden = new Set([...outer, ...declared]);
      // A namespace's block can read the names of its other blocks, which are not in declared.
      const around = n.kind === "TS_MODULE_BLOCK" ? undefined : scope;
      inner = { around, declared, held: new Map() };
    }
    let inside = always && !MAYBE.includes(n.kind);
    const firstOnly = inside && !unbroken && mayStopAfterFirst(n);
    // Only a call and a computed key ask, so not a member: its own `?.` is still unread.
    const isRead =
      unbroken ||
      (inside &&
        !firstOnly &&
        (n.kind === "JS_CALL_EXPRESSION" ||
          n.kind === "JS_COMPUTED_MEMBER_EXPRESSION"));
    const children = n.children().map((child, i) => {
      const runs = inside && (!firstOnly || i === 0);
      const entry = {
        always: runs,
        n: child,
        outer: hidden,
        scope: inner,
        unbroken: i === 0 && isRead && CHAIN_LINKS.includes(n.kind),
      };
      if (inside && n.kind.endsWith("_LIST") && mayExit(child)) inside = false;
      return entry;
    });
    // The last one added is walked first. The value runs before its name is assigned:
    // `search = search.create({})`.
    if (n.kind !== "JS_ASSIGNMENT_EXPRESSION") children.reverse();
    for (const child of children) left.push(child);
  }
  return assigned;
}

/**
 * The identifier a member or call chain starts from (`search` in `search.create().run()`), and
 * how many calls the chain has.
 */
function chainStart(node: AnyJsAstNode | undefined): {
  calls: number;
  root: AnyJsAstNode | undefined;
} {
  let current = node;
  let calls = 0;
  while (
    current?.kind === "JS_CALL_EXPRESSION" ||
    current?.kind === "JS_STATIC_MEMBER_EXPRESSION"
  ) {
    if (current.kind === "JS_CALL_EXPRESSION") calls++;
    current = current.children()[0];
  }
  const root =
    current?.kind === "JS_IDENTIFIER_EXPRESSION" ? current : undefined;
  return { calls, root };
}

/**
 * Whether the file around `node` is a script tagged `@NApiVersion 2.1` or a library, for the
 * uses NetSuite refuses in a 2.1 script and accepts in a 2.0 or 2.x one: `record.Type`
 * (unrunnable-entry-scripts.md, fifth and eighth rounds) and `getParameter()`
 * (module-scope-parameter-and-cache-2-0.md). A script's own tag picks its engine; a library
 * runs on its loader's, so its tag says nothing (apiversion-tag-in-library-body.md; ADR 0016,
 * libraries).
 */
const mayRunAs21 = (node: AnyJsAstNode): boolean =>
  !classify(node).declaredType || isTagged21(fileComments(node));

/** Whether `call` is the object of a `getParameter()` call: `runtime.getCurrentScript().getParameter()`. */
const isParameterRead = ({ parent }: AnyJsAstNode): boolean =>
  parent?.kind === "JS_STATIC_MEMBER_EXPRESSION" &&
  parent.member?.text === "getParameter" &&
  parent.parent?.kind === "JS_CALL_EXPRESSION";

/** The name of the `const` that `value` is the whole value of. */
function constNameOf(value: AnyJsAstNode): string | undefined {
  const declarator = value.parent?.parent;
  if (declarator?.kind !== "JS_VARIABLE_DECLARATOR") return undefined;
  const { id } = declarator;
  return id?.kind === "JS_IDENTIFIER_BINDING" && declarationKind(id) === "const"
    ? id.text
    : undefined;
}

/** What a call's message names for a named import: `create() from N/record`. */
function namedLabel(
  local: string,
  module: string,
  member: string,
  call = "()",
): string {
  return local === member
    ? `${member}${call} from ${module}`
    : `${local}${call} (${member} from ${module})`;
}

/**
 * The calls on an `N/` module (or on what one returned) that run while a `define()`
 * callback runs, or at the top level of an ES module NetSuite reads (`node` is then
 * the module's root): everything outside the functions it declares. A call through a
 * named import (`create()` from N/record) is a call on its module. N/log and N/util
 * are left out: they are globals (C-001), not APIs that need the script running.
 * A call through a variable is left out too, except `getParameter()` on a `const` that holds
 * the `runtime.getCurrentScript()` of the same callback, in a file that `mayRunAs21`.
 */
function computeModuleScopeCalls(node: AnyJsAstNode): ModuleScopeCall[] {
  const factory = factoryOf(node);
  if (!factory) return [];
  const moduleOf = (name: string): string | undefined => {
    const module = factory.moduleNames.has(name)
      ? factory.moduleNames.get(name)
      : factory.namedImports.get(name)?.module;
    return isApiModule(module) ? module : undefined;
  };
  const refusesParameter = mayRunAs21(node);
  const found: ModuleScopeCall[] = [];
  // The start of the last chain read, and how many of its calls are still to come: they are
  // the next ones visited, so a long chain is read once and not once for each call.
  let chain: ReturnType<typeof chainStart> = { calls: 0, root: undefined };
  walkLoading(factory.body, (n, always, hidden, scope) => {
    /** Whether `node` is a call of `getCurrentScript()` from N/runtime. */
    const isScriptCall = (node: AnyJsAstNode | undefined): boolean => {
      if (node?.kind !== "JS_CALL_EXPRESSION") return false;
      const { callee } = node;
      if (callee?.kind === "JS_IDENTIFIER_EXPRESSION") {
        const named = factory.namedImports.get(callee.text);
        return (
          named?.module === "N/runtime" &&
          named.member === "getCurrentScript" &&
          !hidden(callee.text)
        );
      }
      return (
        callee?.kind === "JS_STATIC_MEMBER_EXPRESSION" &&
        callee.member?.text === "getCurrentScript" &&
        callee.object?.kind === "JS_IDENTIFIER_EXPRESSION" &&
        factory.moduleNames.get(callee.object.text) === "N/runtime" &&
        !hidden(callee.object.text)
      );
    };
    const add = (
      call: Pick<
        ModuleScopeCall,
        "direct" | "label" | "method" | "module" | "onScript"
      >,
    ) => {
      const isScript = refusesParameter && isScriptCall(n);
      const added = {
        ...call,
        always,
        node: n,
        parameterRead: isScript && always && isParameterRead(n),
      };
      found.push(added);
      const name = isScript ? constNameOf(n) : undefined;
      if (name) scope.held.set(name, added);
    };
    if (n.kind === "JS_CALL_EXPRESSION") {
      const isInChain = chain.calls > 0;
      if (isInChain) chain.calls--;
      const called = n.children()[0];
      const callee = withoutPromise(called);
      const named =
        callee?.kind === "JS_IDENTIFIER_EXPRESSION" && !hidden(callee.text)
          ? factory.namedImports.get(callee.text)
          : undefined;
      if (named && isApiModule(named.module) && callee) {
        add({
          direct: true,
          label: namedLabel(callee.text, named.module, named.member),
          method: named.member,
          module: named.module,
          onScript: false,
        });
      } else if (callee?.kind === "JS_STATIC_MEMBER_EXPRESSION") {
        const [object, member] = callee.children();
        if (!isInChain) chain = chainStart(object);
        const { root } = chain;
        const isParameter = refusesParameter && member?.text === "getParameter";
        const script =
          isParameter && object?.kind === "JS_IDENTIFIER_EXPRESSION"
            ? heldScript(scope, object.text)
            : undefined;
        if (script && always) script.parameterRead = true;
        const module =
          script?.module ??
          (root && !hidden(root.text) ? moduleOf(root.text) : undefined);
        if (module && member) {
          const direct =
            !script &&
            object?.kind === "JS_IDENTIFIER_EXPRESSION" &&
            factory.moduleNames.has(object.text);
          add({
            direct,
            label: direct
              ? `${called && oneLine(called)}()`
              : `${member.text}() on an ${module} object`,
            method: member.text,
            module,
            onScript: isParameter && (!!script || isScriptCall(object)),
          });
        }
      }
    }
  });
  return found;
}
export const moduleScopeCalls = perNode(computeModuleScopeCalls);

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
// docs/verification/results/unrunnable-entry-scripts.md, and for `cache.getCache()`
// module-scope-parameter-and-cache.md, where it worked once the script record existed). `runtime.getCurrentScript()`
// and `search.createColumn()` were accepted, as was `error.create()` in a library (fifth
// round); the refused `log` calls are refusedUsesInDefine's.
const REFUSED_CALLS: Record<string, string[]> = {
  "N/cache": ["getCache"],
  "N/format": ["format"],
  "N/runtime": ["getCurrentUser"],
  "N/search": ["create"],
};

/**
 * True for a call that makes a script unrunnable while its `define` callback runs (in
 * a library, a 2.1 script that lists it): a governed call (verified 2026.2 for seven
 * calls, one from each of seven modules, refused at script record creation:
 * unrunnable-entry-scripts.md), one of the ungoverned calls above, or a `getParameter()` on
 * the current script of a 2.1 script or a library (module-scope-parameter-and-cache.md).
 * Only when nothing
 * keeps it from running: inside `try` it was caught and the record was created.
 * It does not look at which `define()` call holds it: callers check that with
 * isModuleScopeChecked (the first `define`, or an `esScript` ES module, of a script
 * with `@NScriptType`, server or client, or of a library: ADR 0016, "Libraries, as
 * they are normally loaded").
 */
export function isRefusedInDefine(call: ModuleScopeCall): boolean {
  if (!call.always) return false;
  return (
    call.onScript ||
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
 * The `log` calls (through N/log, a named import from it, or the global) and
 * `runtime.envType` reads (through N/runtime or a named import) that always run while
 * a `define()` callback runs, or at the top level of an ES module NetSuite reads, which
 * its build puts in that callback. NetSuite refused `runtime.envType`,
 * `log.debug` both ways, and `log.audit`, `log.error` and `log.emergency` at script
 * record creation (unrunnable-entry-scripts.md). A `log` that is not the global is left
 * alone: one that the callback, its parameters or a scope around the `define` declares or
 * assigns to (isOwnName, walkLoading), unless it only declares the global (namesOutside). Also a `record.Type` read through N/record in a
 * script tagged `@NApiVersion 2.1`, or in a library: it refused a 2.1 record, and worked in a 2.x one,
 * which runs on SuiteScript 2.0, as does a library a 2.x script loads
 * (unrunnable-entry-scripts.md, fifth and sixth rounds). The other enums tested
 * (`search.Summary`, `search.Sort`, `format.Timezone`, `https.Method`,
 * `serverWidget.FieldType`) worked.
 */
export function refusedUsesInDefine(node: AnyJsAstNode): RefusedUse[] {
  const factory = factoryOf(node);
  if (!factory) return [];
  const params = factory.moduleNames;
  // What `hidden` leaves out: an ES module's own names, and those around a callback's body.
  const ownLog = isOwnName(factory.body, "log");
  const isModule = (
    hidden: (name: string) => boolean,
    name: string,
    module: string,
    global: boolean,
  ) =>
    !hidden(name) &&
    (params.has(name) ? params.get(name) === module : global && !ownLog);
  const reportRecordType = mayRunAs21(node);
  const found: RefusedUse[] = [];
  walkLoading(factory.body, (n, always, hidden) => {
    if (!always) return;
    // The same uses through a named import: `envType`, `Type`, `debug()` from N/log.
    const named =
      n.kind === "JS_IDENTIFIER_EXPRESSION" && !hidden(n.text)
        ? factory.namedImports.get(n.text)
        : undefined;
    if (named) {
      const { module, member } = named;
      if (module === "N/runtime" && member === "envType") {
        found.push({ label: namedLabel(n.text, module, member, ""), node: n });
      } else if (
        reportRecordType &&
        module === "N/record" &&
        member === "Type"
      ) {
        found.push({ label: namedLabel(n.text, module, member, ""), node: n });
      } else if (
        module === "N/log" &&
        // An identifier right below a call is its callee; arguments sit in a list.
        n.parent?.kind === "JS_CALL_EXPRESSION"
      ) {
        found.push({
          label: namedLabel(n.text, module, member),
          node: n.parent,
        });
      }
      return;
    }
    if (n.kind === "JS_STATIC_MEMBER_EXPRESSION") {
      const [object, member] = n.children();
      if (object?.kind === "JS_IDENTIFIER_EXPRESSION" && member) {
        if (
          member.text === "envType" &&
          isModule(hidden, object.text, "N/runtime", false)
        ) {
          found.push({ label: `${object.text}.envType`, node: n });
        } else if (
          reportRecordType &&
          member.text === "Type" &&
          isModule(hidden, object.text, "N/record", false)
        ) {
          found.push({ label: `${object.text}.Type`, node: n });
        } else if (
          object.text === "log" &&
          isModule(hidden, "log", "N/log", true) &&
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
 * noRefusedModuleScopeCalls' when unrunnable.
 */
export interface ModuleScopeApiFinding extends SplitFinding {
  node: AnyJsAstNode;
  label: string;
}

/**
 * The governed calls and the uses refused while `node`'s factory runs (a `define`
 * callback, or the top level of an ES module NetSuite reads): the module calls first,
 * in source order, then the other refused uses. Unrunnable: a call or use
 * isRefusedInDefine or refusedUsesInDefine finds, in a factory that
 * isModuleScopeChecked (the first `define` or an `esScript` ES module, of a script with
 * `@NScriptType` or of a library): NetSuite refuses the script record (unrunnable-entry-scripts.md). Not: a
 * governed call that may not run (inside `try`, a condition, a loop or after an early
 * `return`: walkLoading), in a second `define`, or in a file whose type is only implied; it still
 * fails when it runs. noModuleScopeInit reports the ungoverned calls left over.
 */
function computeModuleScopeApiFindings(
  node: AnyJsAstNode,
): ModuleScopeApiFinding[] {
  const checked = isModuleScopeChecked(node);
  const found: ModuleScopeApiFinding[] = [];
  for (const c of moduleScopeCalls(node)) {
    const unrunnable = checked && isRefusedInDefine(c);
    if (unrunnable || isGoverned(c)) {
      found.push({ label: c.label, node: c.node, unrunnable });
    }
  }
  if (!checked) return found;
  for (const use of refusedUsesInDefine(node)) {
    found.push({ ...use, unrunnable: true });
  }
  return found;
}
export const moduleScopeApiFindings = perNode(computeModuleScopeApiFindings);
