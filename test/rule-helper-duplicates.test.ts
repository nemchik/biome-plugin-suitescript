import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { parseSync } from "oxc-parser";

const root = fileURLToPath(new URL("../", import.meta.url));
const rulesDir = join(root, "src/rules");
const libDir = join(root, "src/lib");

type Node = { type: string; [key: string]: unknown };

/** Names a pattern binds: `a`, `{ a, b: c }`, `[a, ...b]`, `a = 1`. */
function bound(pattern: Node | null | undefined): string[] {
  if (!pattern) return [];
  switch (pattern.type) {
    case "Identifier":
      return [pattern.name as string];
    case "ObjectPattern":
      return (pattern.properties as Node[]).flatMap((p) =>
        bound((p.type === "RestElement" ? p.argument : p.value) as Node),
      );
    case "ArrayPattern":
      return (pattern.elements as Node[]).flatMap(bound);
    case "AssignmentPattern":
      return bound(pattern.left as Node);
    case "RestElement":
      return bound(pattern.argument as Node);
    default:
      return [];
  }
}

/** Top-level `const`, `let`, `var`, `function` and `class` names, exported or not. */
function declared(source: string, file: string): string[] {
  const { program } = parseSync(file, source);
  const names: string[] = [];
  for (const statement of program.body as unknown as Node[]) {
    const node =
      statement.type === "ExportNamedDeclaration" && statement.declaration
        ? (statement.declaration as Node)
        : statement;
    if (node.type === "VariableDeclaration") {
      for (const d of node.declarations as Node[])
        names.push(...bound(d.id as Node));
    } else if (
      node.type === "FunctionDeclaration" ||
      node.type === "ClassDeclaration"
    ) {
      names.push(...bound(node.id as Node));
    }
  }
  return names;
}

/** Names a module exports: `export const`, `export function`, `export { a, b as c }`. */
function exported(source: string, file: string): string[] {
  const { program } = parseSync(file, source);
  const names: string[] = [];
  for (const statement of program.body as unknown as Node[]) {
    if (statement.type !== "ExportNamedDeclaration") continue;
    const decl = statement.declaration as Node | null;
    if (decl?.type === "VariableDeclaration") {
      for (const d of decl.declarations as Node[])
        names.push(...bound(d.id as Node));
    } else if (decl) {
      names.push(...bound(decl.id as Node));
    }
    for (const specifier of statement.specifiers as Node[]) {
      const name = specifier.exported as Node;
      names.push((name.name ?? name.value) as string);
    }
  }
  return names;
}

/**
 * Names that several rules declare on purpose, because each holds different data
 * (a different header list, a different table). Move shared data into `src/lib/`
 * instead of listing it here, and give each name its reason.
 */
const ALLOWED: Record<string, string> = {
  BLOCKED: "a different header list in each rule",
  ENTRY_POINTS: "a table in one rule and a set of names in the other",
  GLOBALS: "a name-to-module record in one rule and a name list in the other",
  LITERALS: "a different list of literal node kinds in each rule",
  REQUIRED: "a different required-option table in each rule",
};

/** Every name declared at the top level of a rule that another module also declares. */
function duplicates(): { name: string; message: string }[] {
  const lib = new Map<string, string>();
  for (const file of readdirSync(libDir).filter((f) => f.endsWith(".ts"))) {
    const source = readFileSync(join(libDir, file), "utf8");
    for (const name of exported(source, file)) lib.set(name, `src/lib/${file}`);
  }
  const rules = new Map<string, string[]>();
  for (const file of readdirSync(rulesDir).filter((f) => f.endsWith(".ts"))) {
    const source = readFileSync(join(rulesDir, file), "utf8");
    for (const name of declared(source, file))
      rules.set(name, [...(rules.get(name) ?? []), `src/rules/${file}`]);
  }
  const found: { name: string; message: string }[] = [];
  for (const [name, files] of rules) {
    const shared = lib.get(name);
    if (shared)
      found.push({
        message: `${files.join(", ")} declares ${name}, which ${shared} already exports: import it`,
        name,
      });
    if (files.length > 1)
      found.push({
        message: `${name} is declared in ${files.join(", ")}: move it into src/lib/ (or allow-list it with a reason if each holds different data)`,
        name,
      });
  }
  return found;
}

test("a rule does not redeclare a src/lib export or another rule's top-level name", () => {
  assert.deepEqual(
    duplicates()
      .filter(({ name }) => !ALLOWED[name])
      .map(({ message }) => message),
    [],
  );
});

test("each allow-listed duplicate is still duplicated and has a reason", () => {
  const still = new Set(duplicates().map(({ name }) => name));
  for (const [name, reason] of Object.entries(ALLOWED)) {
    assert.ok(reason.length > 0, `${name} needs a reason`);
    assert.ok(still.has(name), `${name} is no longer duplicated: remove it`);
  }
});
