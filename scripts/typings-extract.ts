// Reads the N/ declaration files of @hitc/netsuite-types and extracts, for every
// loadable module, what a lint rule can check without types: the options each
// module-level function takes, its enums, its runtime exports, and which exports
// and options carry a `@deprecated` tag. Apart from that, the enum each option takes
// and the value of each enum member.
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { parseSync } from "oxc-parser";
import { MODULES } from "../src/lib/modules.ts";
import type {
  Alternative,
  EnumMembers,
  EnumValues,
  OptionEnums,
  Typings,
} from "../src/lib/typings.ts";
import {
  ENUM_GAPS,
  EXPORT_GAPS,
  GAPS,
  REQUIREMENT_GAPS,
} from "./typings-gaps.ts";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const typesDir = join(root, "node_modules/@hitc/netsuite-types/N");

// biome-ignore lint/suspicious/noExplicitAny: oxc's AST is large and untyped here
type Node = any;

interface Shape {
  required: Set<string>;
  known: Set<string>;
  open: boolean;
  /** Options tagged `@deprecated`, with the tag's text. */
  deprecated: Map<string, string>;
  /** Options that take an enum and not any string, with the enum's name. */
  enums: Map<string, string>;
}

const emptyShape = (): Shape => ({
  deprecated: new Map(),
  enums: new Map(),
  known: new Set(),
  open: false,
  required: new Set(),
});

interface FileInfo {
  /** The module the file declares, such as `N/file`. */
  module: string;
  /** Each name imported from another declaration file. */
  imports: Map<string, { module: string; name: string }>;
  interfaces: Map<string, Node>;
  aliases: Map<string, Node>;
  /** Each enum's members and their values; null when the declaration gives none. */
  enums: Map<string, EnumMembers>;
  values: Map<string, Node>;
  /** Every overload of a declared function, in order. */
  functionDecls: Map<string, Node[]>;
  kinds: Map<string, "type" | "value">;
  exportedNames: string[];
  exportedValues: string[];
  reexports: boolean;
  reexportSpecs: { source: string; local: string; exported: string }[];
  /** For each declared name, the `@deprecated` text of each declaration (undefined when untagged). */
  deprecations: Map<string, (string | undefined)[]>;
  /** The `@deprecated` text of the doc comment right before a source offset. */
  deprecationAt: (start: number) => string | undefined;
}

/** The text of a doc comment's `@deprecated` tag, up to the next tag. */
function deprecatedText(comment: string): string | undefined {
  const lines = comment
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*\*?\s?/, "").trim());
  const start = lines.findIndex((line) => line.startsWith("@deprecated"));
  if (start < 0) return undefined;
  const text = [lines[start]?.slice("@deprecated".length) ?? ""];
  for (const line of lines.slice(start + 1)) {
    if (line.startsWith("@")) break;
    text.push(line);
  }
  return text.join(" ").replace(/\s+/g, " ").trim();
}

/**
 * The `@deprecated` text of every property signature in the files read so far.
 * Kept by node, not by offset, because an interface copied into another module by a
 * re-export is resolved there.
 */
const deprecatedProperties = new WeakMap<Node, string>();

/** The file each property signature is written in, whose names its type uses (see above). */
const declaringFile = new WeakMap<Node, FileInfo>();

/** Every TSPropertySignature under a node. */
function* propertySignatures(node: Node): Generator<Node> {
  if (!node || typeof node !== "object") return;
  if (Array.isArray(node)) {
    for (const child of node) yield* propertySignatures(child);
    return;
  }
  if (node.type === "TSPropertySignature") yield node;
  for (const [key, value] of Object.entries(node)) {
    if (key !== "parent") yield* propertySignatures(value);
  }
}

/** Whether every declaration of a name is tagged `@deprecated`; its first text if so. */
function deprecationOf(file: FileInfo, name: string): string | undefined {
  const texts = file.deprecations.get(name);
  if (!texts || texts.length === 0 || texts.some((t) => t === undefined)) {
    return undefined;
  }
  return texts[0];
}

const keyName = (key: Node): string | undefined =>
  key?.type === "Identifier"
    ? key.name
    : key?.type === "Literal" && typeof key.value === "string"
      ? key.value
      : undefined;

function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return walk(path);
    return entry.name.endsWith(".d.ts") ? [path] : [];
  });
}

/** The module that a relative path in another module's declaration file names. */
const moduleAt = (from: string, source: string) =>
  `N/${join(dirname(from.slice(2)), source).replaceAll("\\", "/")}`;

function readFile(path: string, module: string): FileInfo {
  const source = readFileSync(path, "utf8");
  const { program, comments } = parseSync(path, source, {
    lang: "ts",
    sourceType: "module",
  });
  const docs = comments.filter(
    (c) => c.type === "Block" && c.value.startsWith("*"),
  );
  const info: FileInfo = {
    aliases: new Map(),
    deprecationAt: (start) => {
      let doc: (typeof docs)[number] | undefined;
      for (const c of docs) {
        if (c.end > start) break;
        doc = c;
      }
      if (!doc || source.slice(doc.end, start).trim() !== "") return undefined;
      return deprecatedText(doc.value);
    },
    deprecations: new Map(),
    enums: new Map(),
    exportedNames: [],
    exportedValues: [],
    functionDecls: new Map(),
    imports: new Map(),
    interfaces: new Map(),
    kinds: new Map(),
    module,
    reexportSpecs: [],
    reexports: false,
    values: new Map(),
  };
  const declare = (node: Node, exported: boolean, start: number) => {
    const deprecated = (name: string) =>
      info.deprecations.set(name, [
        ...(info.deprecations.get(name) ?? []),
        info.deprecationAt(start),
      ]);
    switch (node?.type) {
      case "TSInterfaceDeclaration":
        info.interfaces.set(node.id.name, node);
        info.kinds.set(node.id.name, "type");
        break;
      case "TSTypeAliasDeclaration":
        info.aliases.set(node.id.name, node.typeAnnotation);
        info.kinds.set(node.id.name, "type");
        break;
      case "TSEnumDeclaration": {
        const members: EnumMembers = {};
        for (const member of node.body.members) {
          const name = keyName(member.id);
          // Without an initializer the declaration gives no value: the number
          // TypeScript would assign says nothing about NetSuite.
          if (name) members[name] = member.initializer?.value ?? null;
        }
        info.enums.set(node.id.name, members);
        info.kinds.set(node.id.name, "value");
        deprecated(node.id.name);
        if (exported) info.exportedValues.push(node.id.name);
        break;
      }
      case "VariableDeclaration":
        for (const d of node.declarations) {
          if (d.id?.type !== "Identifier") continue;
          info.values.set(d.id.name, d.id.typeAnnotation?.typeAnnotation);
          info.kinds.set(d.id.name, "value");
          deprecated(d.id.name);
          if (exported) info.exportedValues.push(d.id.name);
        }
        break;
      case "FunctionDeclaration":
      case "TSDeclareFunction":
        if (node.id) {
          info.functionDecls.set(node.id.name, [
            ...(info.functionDecls.get(node.id.name) ?? []),
            node,
          ]);
          info.values.set(node.id.name, node);
          info.kinds.set(node.id.name, "value");
          deprecated(node.id.name);
          if (exported) info.exportedValues.push(node.id.name);
        }
        break;
      case "ClassDeclaration":
      case "TSModuleDeclaration":
        if (node.id?.name) {
          info.kinds.set(node.id.name, "value");
          deprecated(node.id.name);
          if (exported) info.exportedValues.push(node.id.name);
        }
        break;
      default:
    }
  };
  for (const property of propertySignatures(program.body)) {
    declaringFile.set(property, info);
    const text = info.deprecationAt(property.start);
    if (text !== undefined) deprecatedProperties.set(property, text);
  }
  const specifiers: { local: string; exported: string }[] = [];
  for (const item of program.body as Node[]) {
    if (item.type === "ExportNamedDeclaration") {
      if (item.declaration) {
        declare(item.declaration, true, item.start);
        const name = item.declaration.id?.name;
        if (name) info.exportedNames.push(name);
      }
      for (const s of item.specifiers ?? []) {
        const spec = {
          exported: keyName(s.exported) ?? "",
          local: keyName(s.local) ?? "",
        };
        if (item.source)
          info.reexportSpecs.push({ ...spec, source: item.source.value });
        else specifiers.push(spec);
      }
    } else if (item.type === "ImportDeclaration") {
      for (const s of item.specifiers) {
        const name = keyName(s.imported);
        if (name) {
          const from = moduleAt(module, item.source.value);
          info.imports.set(s.local.name, { module: from, name });
        }
      }
    } else if (
      item.type === "ExportAllDeclaration" ||
      item.type === "TSExportAssignment"
    ) {
      info.reexports = true;
    } else {
      declare(
        item.type === "ExportDefaultDeclaration" ? undefined : item,
        false,
        item.start,
      );
    }
  }
  for (const s of specifiers) {
    info.exportedNames.push(s.exported);
    if (
      info.kinds.get(s.local) === "value" &&
      !info.exportedValues.includes(s.exported)
    ) {
      info.exportedValues.push(s.exported);
      if (s.local !== s.exported) {
        // Another module can re-export the alias (`export { delete } from './http'`).
        info.kinds.set(s.exported, "value");
        const overloads = info.functionDecls.get(s.local);
        if (overloads) info.functionDecls.set(s.exported, overloads);
        const value = info.values.get(s.local);
        if (value) info.values.set(s.exported, value);
        const members = info.enums.get(s.local);
        if (members) info.enums.set(s.exported, members);
        const texts = info.deprecations.get(s.local);
        if (texts) info.deprecations.set(s.exported, texts);
      }
    }
  }
  return info;
}

/**
 * The one enum a type is made of, such as `N/file.Encoding`, named by the module that
 * declares it. A union of some of its members, or with its values as strings, is that enum
 * too. Undefined for any other type: an enum or a string, two enums, or an array.
 */
function enumOf(
  type: Node,
  file: FileInfo,
  all: Map<string, FileInfo>,
): string | undefined {
  switch (type?.type) {
    case "TSTypeAnnotation":
    case "TSParenthesizedType":
      return enumOf(type.typeAnnotation, file, all);
    case "TSUnionType": {
      const names = new Set<string | undefined>(
        type.types.map((member: Node) => enumOf(member, file, all)),
      );
      return names.size === 1 ? [...names][0] : undefined;
    }
    case "TSTemplateLiteralType":
      // `${Method}` is the values of Method.
      return type.quasis.every((q: Node) => q.value.raw === "")
        ? enumOf(type.types[0], file, all)
        : undefined;
    case "TSTypeReference": {
      // `Type`, or its member `Type.DATE`.
      const name = type.typeName.left?.name ?? type.typeName.name;
      const from = file.imports.get(name);
      const owner = from ? all.get(from.module) : file;
      const declared = from?.name ?? name;
      return owner?.enums.has(declared)
        ? `${owner.module}.${declared}`
        : undefined;
    }
    default:
      return undefined;
  }
}

/** The properties of a type, or undefined when they cannot be worked out. */
function shapesOf(
  type: Node,
  file: FileInfo,
  all: Map<string, FileInfo>,
  seen = new Set<string>(),
): Shape[] | undefined {
  if (!type) return undefined;
  switch (type.type) {
    case "TSTypeAnnotation":
      return shapesOf(type.typeAnnotation, file, all, seen);
    case "TSParenthesizedType":
      return shapesOf(type.typeAnnotation, file, all, seen);
    case "TSTypeLiteral":
      return [shapeOfMembers(type.members, file, all, seen)].filter(
        Boolean,
      ) as Shape[];
    case "TSUnionType": {
      const out: Shape[] = [];
      for (const member of type.types) {
        if (
          member.type === "TSUndefinedKeyword" ||
          member.type === "TSNullKeyword"
        )
          continue;
        const shapes = shapesOf(member, file, all, seen);
        if (!shapes) return undefined;
        out.push(...shapes);
      }
      return out;
    }
    case "TSIntersectionType": {
      let combined: Shape[] = [emptyShape()];
      for (const member of type.types) {
        const shapes = shapesOf(member, file, all, seen);
        if (!shapes) return undefined;
        combined = combined.flatMap((a) =>
          shapes.map((b) => ({
            deprecated: new Map([...a.deprecated, ...b.deprecated]),
            enums: new Map([...a.enums, ...b.enums]),
            known: new Set([...a.known, ...b.known]),
            open: a.open || b.open,
            required: new Set([...a.required, ...b.required]),
          })),
        );
      }
      return combined;
    }
    case "TSTypeReference": {
      const name =
        type.typeName?.type === "Identifier" ? type.typeName.name : undefined;
      if (!name) return undefined;
      const args: Node[] = type.typeArguments?.params ?? [];
      if (name === "Omit" || name === "Partial" || name === "Required") {
        const inner = shapesOf(args[0], file, all, seen);
        if (!inner) return undefined;
        if (name === "Partial")
          return inner.map((s) => ({ ...s, required: new Set<string>() }));
        if (name === "Required")
          return inner.map((s) => ({ ...s, required: new Set(s.known) }));
        const dropped = new Set<string>();
        const collect = (t: Node): boolean => {
          if (
            t?.type === "TSLiteralType" &&
            typeof t.literal?.value === "string"
          ) {
            dropped.add(t.literal.value);
            return true;
          }
          if (t?.type === "TSUnionType") return t.types.every(collect);
          return false;
        };
        if (!collect(args[1])) return undefined;
        return inner.map((s) => ({
          deprecated: new Map(
            [...s.deprecated].filter(([k]) => !dropped.has(k)),
          ),
          enums: new Map([...s.enums].filter(([k]) => !dropped.has(k))),
          known: new Set([...s.known].filter((k) => !dropped.has(k))),
          open: s.open,
          required: new Set([...s.required].filter((k) => !dropped.has(k))),
        }));
      }
      if (args.length > 0) return undefined;
      if (seen.has(name)) return undefined;
      const nextSeen = new Set(seen).add(name);
      const owner = [file, ...all.values()].find(
        (f) => f.interfaces.has(name) || f.aliases.has(name),
      );
      if (!owner) return undefined;
      const iface = owner.interfaces.get(name);
      if (iface) {
        const own = shapeOfMembers(iface.body.body, owner, all, nextSeen);
        if (!own) return undefined;
        let result: Shape[] = [own];
        for (const parent of iface.extends ?? []) {
          const parentName = parent.expression?.name;
          if (!parentName || parent.typeArguments) return undefined;
          const parents = shapesOf(
            {
              type: "TSTypeReference",
              typeName: { name: parentName, type: "Identifier" },
            },
            owner,
            all,
            nextSeen,
          );
          if (!parents) return undefined;
          result = result.flatMap((a) =>
            parents.map((b) => ({
              deprecated: new Map([...b.deprecated, ...a.deprecated]),
              enums: new Map([...b.enums, ...a.enums]),
              known: new Set([...a.known, ...b.known]),
              open: a.open || b.open,
              required: new Set([...a.required, ...b.required]),
            })),
          );
        }
        return result;
      }
      return shapesOf(owner.aliases.get(name), owner, all, nextSeen);
    }
    default:
      return undefined;
  }
}

function shapeOfMembers(
  members: Node[],
  file: FileInfo,
  all: Map<string, FileInfo>,
  seen: Set<string>,
): Shape | undefined {
  const shape = emptyShape();
  for (const member of members) {
    if (member.type === "TSIndexSignature") {
      shape.open = true;
    } else if (member.type === "TSPropertySignature") {
      const name = keyName(member.key);
      if (!name || member.computed) {
        shape.open = true;
        continue;
      }
      shape.known.add(name);
      if (!member.optional) shape.required.add(name);
      const deprecated = deprecatedProperties.get(member);
      if (deprecated !== undefined) shape.deprecated.set(name, deprecated);
      const declaredIn = declaringFile.get(member) ?? file;
      const enumName = enumOf(member.typeAnnotation, declaredIn, all);
      if (enumName) shape.enums.set(name, enumName);
    }
  }
  void seen;
  return shape;
}

/** The call shapes (parameter lists) of an exported function or function-typed constant. */
function signaturesOf(name: string, file: FileInfo): Node[][] | undefined {
  const overloads = file.functionDecls.get(name);
  if (overloads) return overloads.map((fn) => fn.params);
  const value = file.values.get(name);
  if (!value) return undefined;
  if (value.type === "TSFunctionType") return [value.params];
  if (
    value.type === "TSTypeReference" &&
    value.typeName?.type === "Identifier"
  ) {
    const iface = file.interfaces.get(value.typeName.name);
    if (!iface) return undefined;
    const calls = iface.body.body.filter(
      (m: Node) => m.type === "TSCallSignatureDeclaration",
    );
    return calls.length > 0 ? calls.map((c: Node) => c.params) : undefined;
  }
  return undefined;
}

/** The shapes of a call's options (its first parameter), or undefined when unknown. */
function optionShapes(
  params: Node[],
  file: FileInfo,
  all: Map<string, FileInfo>,
): Shape[] | undefined {
  const first = params[0];
  if (first?.type !== "Identifier") return undefined;
  const shapes = shapesOf(first.typeAnnotation, file, all);
  return shapes && shapes.length > 0 ? shapes : undefined;
}

function alternativesOf(shapes: Shape[] | undefined): Alternative[] | 0 {
  if (!shapes) return 0;
  return shapes.map((s) => {
    const alt: Alternative = [[...s.required].sort(), [...s.known].sort()];
    if (s.open) alt.push(1);
    return alt;
  });
}

/** Every declaration file, by the module it declares. */
function readFiles(): Map<string, FileInfo> {
  const files = new Map<string, FileInfo>();
  for (const path of walk(typesDir)) {
    const name = `N/${relative(typesDir, path)
      .replaceAll("\\", "/")
      .replace(/\.d\.ts$/, "")}`;
    files.set(name, readFile(path, name));
  }
  // `export { get } from './http'` brings the other module's declarations along.
  for (const [name, file] of files) {
    for (const spec of file.reexportSpecs) {
      const target = files.get(moduleAt(name, spec.source));
      if (target?.kinds.get(spec.local) !== "value") continue;
      file.exportedValues.push(spec.exported);
      const value = target.values.get(spec.local);
      if (value) {
        file.values.set(spec.exported, value);
        const overloads = target.functionDecls.get(spec.local);
        if (overloads) file.functionDecls.set(spec.exported, overloads);
        for (const [key, iface] of target.interfaces)
          file.interfaces.set(key, iface);
        for (const [key, alias] of target.aliases) file.aliases.set(key, alias);
      }
      const members = target.enums.get(spec.local);
      if (members) file.enums.set(spec.exported, members);
      const texts = target.deprecations.get(spec.local);
      if (texts) file.deprecations.set(spec.exported, texts);
    }
  }
  return files;
}

export function extractTypings(applyGaps = true): Typings {
  const files = readFiles();
  const out: Typings = {};
  for (const module of Object.keys(MODULES).sort()) {
    const file = files.get(module);
    if (!file) continue;
    const functions: Record<string, Alternative[] | 0> = {};
    const deprecatedOptions: Record<string, Record<string, string>> = {};
    for (const name of file.exportedValues) {
      if (file.enums.has(name)) continue;
      const signatures = signaturesOf(name, file);
      if (!signatures) continue;
      const shapes = signatures.map((params) =>
        optionShapes(params, file, files),
      );
      const alternatives = shapes.map(alternativesOf);
      functions[name] = alternatives.includes(0)
        ? 0
        : (alternatives.flat() as Alternative[]);
      // An option is deprecated when every call shape that knows it tags it.
      const known = shapes.flatMap((list) => list ?? []);
      const options: Record<string, string> = {};
      for (const option of new Set(
        known.flatMap((s) => [...s.deprecated.keys()]),
      )) {
        const knowing = known.filter((s) => s.known.has(option));
        if (knowing.every((s) => s.deprecated.has(option))) {
          options[option] = knowing[0]?.deprecated.get(option) ?? "";
        }
      }
      if (Object.keys(options).length > 0) deprecatedOptions[name] = options;
    }
    const deprecated: Record<string, string> = {};
    for (const name of new Set(file.exportedValues)) {
      const text = deprecationOf(file, name);
      if (text !== undefined) deprecated[name] = text;
    }
    const enums: Record<string, string[]> = {};
    for (const name of file.exportedValues) {
      const members = file.enums.get(name);
      if (members) enums[name] = Object.keys(members).sort();
    }
    out[module] = {
      ...(Object.keys(deprecated).length > 0 ? { deprecated } : {}),
      ...(Object.keys(deprecatedOptions).length > 0
        ? { deprecatedOptions }
        : {}),
      enums,
      ...(file.reexports
        ? {}
        : { exports: [...new Set(file.exportedValues)].sort() }),
      functions,
    };
  }
  if (applyGaps) {
    for (const gap of GAPS) {
      const alternatives = out[gap.module]?.functions[gap.fn];
      if (!alternatives) continue;
      for (const alternative of alternatives) {
        alternative[1] = [
          ...new Set([...alternative[1], ...gap.options]),
        ].sort();
      }
    }
    for (const gap of REQUIREMENT_GAPS) {
      const alternatives = out[gap.module]?.functions[gap.fn];
      if (!alternatives) continue;
      for (const alternative of alternatives) {
        alternative[0] = alternative[0].filter(
          (option) => !gap.options.includes(option),
        );
      }
    }
    for (const gap of EXPORT_GAPS) {
      const entry = out[gap.module];
      const exports = entry?.exports;
      if (!entry || !exports) {
        throw new Error(
          `${gap.module} has no export list to add ${gap.name} to (unknown or re-exports everything)`,
        );
      }
      entry.exports = [...new Set([...exports, gap.name])].sort();
    }
    for (const gap of ENUM_GAPS) {
      const enums = out[gap.module]?.enums;
      const members =
        enums && Object.hasOwn(enums, gap.enum) ? enums[gap.enum] : undefined;
      if (!enums || !members) {
        throw new Error(`${gap.module} has no enum ${gap.enum} to add to`);
      }
      enums[gap.enum] = [...new Set([...members, ...gap.members])].sort();
    }
  }
  return out;
}

/** The enum each option takes, and the value of each enum member. */
export function extractEnums(): {
  optionEnums: OptionEnums;
  values: EnumValues;
} {
  const files = readFiles();
  const optionEnums: OptionEnums = {};
  const values: EnumValues = {};
  for (const module of Object.keys(MODULES).sort()) {
    const file = files.get(module);
    if (!file) continue;
    for (const [name, members] of file.enums) {
      values[`${module}.${name}`] = members;
    }
    const functions: Record<string, Record<string, string>> = {};
    for (const name of file.exportedValues) {
      const read = (signaturesOf(name, file) ?? []).map((params) =>
        optionShapes(params, file, files),
      );
      // A call shape that cannot be read may take any string.
      if (read.includes(undefined)) continue;
      const shapes = read.flatMap((shape) => shape ?? []);
      const options: Record<string, string> = {};
      for (const [option, enumName] of shapes.flatMap((s) => [...s.enums])) {
        const knowing = shapes.filter((s) => s.known.has(option));
        if (knowing.every((s) => s.enums.get(option) === enumName)) {
          options[option] = enumName;
        }
      }
      if (Object.keys(options).length > 0) functions[name] = options;
    }
    if (Object.keys(functions).length > 0) optionEnums[module] = functions;
  }
  for (const gap of ENUM_GAPS) {
    const members = values[`${gap.module}.${gap.enum}`];
    if (!members) {
      throw new Error(`${gap.module} has no enum ${gap.enum} to add to`);
    }
    for (const member of gap.members) members[member] ??= null;
  }
  return { optionEnums, values };
}
