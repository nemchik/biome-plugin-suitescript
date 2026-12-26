// Helpers over Biome's JS plugin AST for AMD `define()` and ES `import`/`export`.
import type { AnyJsAstNode } from "@biomejs/runtime/plugin";
import { type Dependency, defineDependencies } from "./define.ts";
import { objectMembers, propertyKeyName, unquote } from "./options.ts";
import { isToken, rootItems } from "./tags.ts";

/**
 * The modules a node loads: a define() call's dependencies, whatever its factory is
 * (defineDependencies), or an `import` statement's module. An import's binding is its
 * namespace (`* as record`), or else its default import. A top-level `import type` loads
 * nothing (`erased`), so it has none; a caller that wants the name it gives reads
 * `moduleSource` (#272).
 */
export function dependencies(node: AnyJsAstNode): Dependency[] {
  if (node.kind === "JS_CALL_EXPRESSION") return defineDependencies(node);
  const source = node.kind === "JS_IMPORT" ? moduleSource(node) : undefined;
  if (!source || source.erased) return [];
  const { defaultImport, name, nameNode, namespace } = source;
  return [{ name, nameNode, param: namespace[0] ?? defaultImport[0] }];
}

/** Whether a node has the `type` keyword among its own tokens (`import type`, `{ type A }`). */
function hasTypeKeyword(node: AnyJsAstNode): boolean {
  return node
    .childrenWithTokens()
    .some((c) => isToken(c) && c.kind === "TYPE_KW");
}

/** A named value import: the local binding and the module member it reads. */
export interface NamedImport {
  binding: AnyJsAstNode;
  member: string;
}

/**
 * A module an ES `import` or `export ... from` names, as a compiler sees it. The
 * compiled `define` never lists the module when it is `erased`, and by default not when
 * it is `typeOnly`. Even when it is neither, a TypeScript compiler drops an import whose
 * bindings are used only as types; it keeps one that is `alwaysKept`.
 */
export interface ModuleSource {
  name: string;
  nameNode: AnyJsAstNode;
  /** `import type` or `export type`: every compiler setting drops it, so it never loads. */
  erased: boolean;
  /**
   * `erased`, or named specifiers that are each `type` with no default import beside
   * them, which is a value import. TypeScript's `verbatimModuleSyntax` keeps the second
   * as `import {} from "x"`, so it can still load.
   */
  typeOnly: boolean;
  /**
   * A side-effect `import "x"` or an `export * from "x"`: loaded whatever the file uses,
   * so every compiler keeps it (swc 1.16.31 keeps both as `define` dependencies, #271).
   */
  alwaysKept: boolean;
  /** The binding of a namespace import (`* as record`), which holds the whole module. */
  namespace: AnyJsAstNode[];
  /**
   * The binding of a default import. What it holds depends on the build: the module
   * with interop, its `default` member without (swc's `noInterop`), so it is not read
   * as the module.
   */
  defaultImport: AnyJsAstNode[];
  /** The named value imports. */
  named: NamedImport[];
  /**
   * Empty braces, `import {} from "x"` or `export {} from "x"`: swc 1.16.31 keeps the
   * module and tsc 5.9.3 drops it (#290).
   */
  noSpecifiers: boolean;
  /** In a `declare module` or `declare global` block, which emits no code: never loaded. */
  ambient: boolean;
}

/** The module an `import` or an `export ... from` item names; undefined for any other item. */
export function moduleSource(item: AnyJsAstNode): ModuleSource | undefined {
  if (item.kind !== "JS_IMPORT" && item.kind !== "JS_EXPORT") return undefined;
  const clause = item.children().find((c) => c.kind !== "JS_DECORATOR_LIST");
  const source = clause?.children().find((c) => c.kind === "JS_MODULE_SOURCE");
  if (!clause || !source) return undefined;
  const namespace: AnyJsAstNode[] = [];
  const defaultImport: AnyJsAstNode[] = [];
  const named: NamedImport[] = [];
  let specifiers = 0;
  let typeSpecifiers = 0;
  for (const part of clause.children()) {
    if (
      part.kind === "JS_DEFAULT_IMPORT_SPECIFIER" ||
      part.kind === "JS_NAMESPACE_IMPORT_SPECIFIER"
    ) {
      const binding = part
        .children()
        .find((c) => c.kind === "JS_IDENTIFIER_BINDING");
      if (binding) {
        (part.kind === "JS_NAMESPACE_IMPORT_SPECIFIER"
          ? namespace
          : defaultImport
        ).push(binding);
      }
    } else if (
      part.kind === "JS_NAMED_IMPORT_SPECIFIERS" ||
      part.kind === "JS_EXPORT_NAMED_FROM_SPECIFIER_LIST"
    ) {
      const list =
        part.kind === "JS_NAMED_IMPORT_SPECIFIERS"
          ? (part.children()[0]?.children() ?? [])
          : part.children();
      for (const specifier of list) {
        specifiers++;
        if (hasTypeKeyword(specifier)) {
          typeSpecifiers++;
          continue;
        }
        const binding = specifier
          .children()
          .find((c) => c.kind === "JS_IDENTIFIER_BINDING");
        const member = specifier
          .children()
          .find((c) => c.kind === "JS_LITERAL_EXPORT_NAME");
        if (binding && item.kind === "JS_IMPORT") {
          named.push({
            binding,
            member: member ? unquote(member.text) : binding.text,
          });
        }
      }
    }
  }
  const erased = hasTypeKeyword(clause);
  const typeOnly =
    erased ||
    (defaultImport.length === 0 &&
      specifiers > 0 &&
      typeSpecifiers === specifiers);
  const alwaysKept =
    !typeOnly &&
    (clause.kind === "JS_IMPORT_BARE_CLAUSE" ||
      (clause.kind === "JS_EXPORT_FROM_CLAUSE" &&
        !clause.children().some((c) => c.kind === "JS_EXPORT_AS_CLAUSE")));
  return {
    alwaysKept,
    ambient: item.ancestors().some((a) => a.kind === "TS_MODULE_BLOCK"),
    defaultImport,
    erased,
    name: source.text.slice(1, -1),
    named,
    nameNode: source,
    namespace,
    noSpecifiers:
      specifiers === 0 &&
      (clause.kind === "JS_IMPORT_NAMED_CLAUSE" ||
        clause.kind === "JS_EXPORT_NAMED_FROM_CLAUSE"),
    typeOnly,
  };
}

/**
 * The module a top-level item names, whether or not it loads: an `import` or
 * `export ... from`, types included, or TypeScript's `import x = require("y")`.
 */
export function namedModule(item: AnyJsAstNode): string | undefined {
  // `export import x = require("y")` is an export of one.
  const declaration = [item, ...item.children()].find(
    (n) => n.kind === "TS_IMPORT_EQUALS_DECLARATION",
  );
  if (!declaration) return moduleSource(item)?.name;
  const { moduleReference } = declaration;
  return moduleReference?.kind === "TS_EXTERNAL_MODULE_REFERENCE" &&
    moduleReference.source
    ? unquote(moduleReference.source.text)
    : undefined;
}

/**
 * Whether the compiled `define` of an ES module lists `source` as a dependency, read
 * without guessing: a value import or re-export in JavaScript, except one with
 * `noSpecifiers`; in a TypeScript source only one that is `alwaysKept`, since a compiler
 * drops an import whose bindings are used only as types, which the plugin cannot see.
 * One JavaScript case is not seen either: tsc 5.9.3, compiling a whole program, drops an
 * `export { X } from` whose every name is only a type (#290). An `ambient` one never
 * counts.
 */
export function isCompiledDependency(
  source: ModuleSource,
  typescript: boolean,
): boolean {
  if (source.typeOnly || source.ambient) return false;
  return typescript ? source.alwaysKept : !source.noSpecifiers;
}

/** Property names of an object literal; `opaque` when a spread or a computed key hides some. */
export function objectNames(object: AnyJsAstNode): {
  names: string[];
  opaque: boolean;
} {
  const members = objectMembers(object);
  const names: string[] = [];
  let opaque = false;
  for (const m of members) {
    if (
      m.kind === "JS_SPREAD" ||
      m.children()[0]?.kind === "JS_COMPUTED_MEMBER_NAME"
    ) {
      opaque = true;
    } else {
      const name = propertyKeyName(m);
      if (name) names.push(name);
    }
  }
  return { names, opaque };
}

/**
 * Whether the file has a top-level `import` or `export`: an ES module source,
 * with or without a `define` of its own. Its build wraps the file in a `define` and
 * decides the syntax of what NetSuite reads (ADR 0017). TypeScript's
 * `import x = require("y")` counts: it makes the file a module too, and an `import x = A.b`,
 * which only names a namespace's member, does not. An `import()` or `import.meta` alone does
 * not count either: an AMD file can have either. That NetSuite reads the first as any other
 * ES module is inferred from compiled-entry-point-shapes.md (ADR 0016, "one mechanism covers
 * every case it reaches"): tsc 5.9.3 emits the same `define` call,
 * dependencies and exports for it as for `import * as x from "y"`.
 */
export function hasModuleSyntax(root: AnyJsAstNode): boolean {
  return rootItems(root).some(
    (item) =>
      item.kind === "JS_IMPORT" ||
      item.kind === "JS_EXPORT" ||
      (item.kind === "TS_IMPORT_EQUALS_DECLARATION" &&
        item.children().some((c) => c.kind === "TS_EXTERNAL_MODULE_REFERENCE")),
  );
}

// Exported declarations that exist only as types: nothing at run time.
const TYPE_ONLY_EXPORTS = new Set([
  "TS_DECLARE_FUNCTION_DECLARATION",
  "TS_EXPORT_DECLARE_CLAUSE",
  "TS_INTERFACE_DECLARATION",
  "TS_TYPE_ALIAS_DECLARATION",
]);

/** The name bound by a declaration (`function x`, `class X`, `enum E`, `namespace N`). */
function declaredName(declaration: AnyJsAstNode): string | undefined {
  return declaration
    .children()
    .find(
      (c) =>
        c.kind === "JS_IDENTIFIER_BINDING" ||
        c.kind === "TS_IDENTIFIER_BINDING",
    )?.text;
}

/**
 * The names an ES module exports at run time, undefined for each it exports that cannot
 * be read: `export *` from another module, TypeScript's `export =`, or a destructuring
 * declaration.
 */
function runtimeExports(moduleNode: AnyJsAstNode): (string | undefined)[] {
  const names: (string | undefined)[] = [];
  for (const item of rootItems(moduleNode)) {
    if (item.kind !== "JS_EXPORT") continue;
    const clause = item.children().find((c) => c.kind !== "JS_DECORATOR_LIST");
    if (!clause || TYPE_ONLY_EXPORTS.has(clause.kind)) continue;
    switch (clause.kind) {
      case "JS_EXPORT_DEFAULT_DECLARATION_CLAUSE":
      case "JS_EXPORT_DEFAULT_EXPRESSION_CLAUSE":
        names.push("default");
        break;
      case "JS_FUNCTION_DECLARATION":
      case "JS_CLASS_DECLARATION":
      case "TS_ENUM_DECLARATION":
      case "TS_MODULE_DECLARATION": {
        names.push(declaredName(clause));
        break;
      }
      case "JS_VARIABLE_DECLARATION_CLAUSE": {
        const declarators =
          clause.children()[0]?.children()[0]?.children() ?? [];
        for (const d of declarators) {
          const id = d.children()[0];
          names.push(
            id?.kind === "JS_IDENTIFIER_BINDING" ? id.text : undefined,
          );
        }
        break;
      }
      case "JS_EXPORT_NAMED_CLAUSE":
      case "JS_EXPORT_NAMED_FROM_CLAUSE": {
        if (hasTypeKeyword(clause)) break;
        const list =
          clause
            .children()
            .find(
              (c) =>
                c.kind === "JS_EXPORT_NAMED_SPECIFIER_LIST" ||
                c.kind === "JS_EXPORT_NAMED_FROM_SPECIFIER_LIST",
            )
            ?.children() ?? [];
        for (const specifier of list) {
          if (hasTypeKeyword(specifier)) continue;
          // The exported name is the last name: `a`, `a as b`.
          const exported = [
            ...specifier.children(),
            ...(specifier
              .children()
              .find((c) => c.kind === "JS_EXPORT_AS_CLAUSE")
              ?.children() ?? []),
          ]
            .filter(
              (c) =>
                c.kind === "JS_LITERAL_EXPORT_NAME" ||
                c.kind === "JS_REFERENCE_IDENTIFIER",
            )
            .at(-1);
          names.push(exported && unquote(exported.text));
        }
        break;
      }
      case "JS_EXPORT_FROM_CLAUSE": {
        if (hasTypeKeyword(clause)) break;
        const as = clause
          .children()
          .find((c) => c.kind === "JS_EXPORT_AS_CLAUSE");
        const name = as
          ?.children()
          .find((c) => c.kind === "JS_LITERAL_EXPORT_NAME")?.text;
        names.push(name && unquote(name));
        break;
      }
      default:
        names.push(undefined);
    }
  }
  return names;
}

/**
 * The names an ES module exports at run time, which its compiled `define` sets on
 * `exports`: what NetSuite reads as the entry points (verified 2026.2,
 * docs/verification/results/compiled-entry-point-shapes.md). `default` is one of them
 * when the module has a default export: NetSuite does not unwrap it. Type-only exports
 * are left out. Undefined when a name cannot be read: `export *` from another module,
 * TypeScript's `export =`, or a destructuring declaration.
 */
export function esRuntimeExports(
  moduleNode: AnyJsAstNode,
): string[] | undefined {
  const names = runtimeExports(moduleNode);
  const readable = names.filter((name) => name !== undefined);
  return readable.length === names.length ? readable : undefined;
}

/**
 * The names an ES module exports that can be entry points: its runtime exports without
 * `default`, which NetSuite does not unwrap. Undefined when a name cannot be read, as in
 * `esRuntimeExports`.
 */
export const esExportNames = (moduleNode: AnyJsAstNode): string[] | undefined =>
  esRuntimeExports(moduleNode)?.filter((name) => name !== "default");

/**
 * The names in `esExportNames` that can be read, also when others cannot: enough to tell
 * what a file is, since a name that cannot be read takes none away.
 */
export const readableExportNames = (moduleNode: AnyJsAstNode): string[] =>
  runtimeExports(moduleNode).filter(
    (name): name is string => name !== undefined && name !== "default",
  );
