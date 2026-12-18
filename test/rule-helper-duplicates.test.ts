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

/** Top-level `const`, `let`, `var`, `function`, `class`, `type`, `interface` and `enum` names, exported or not. */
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
      node.type === "ClassDeclaration" ||
      node.type === "TSTypeAliasDeclaration" ||
      node.type === "TSInterfaceDeclaration" ||
      node.type === "TSEnumDeclaration"
    ) {
      names.push(...bound(node.id as Node));
    }
  }
  return names;
}

type Kind = "rule-vs-lib" | "lib-vs-lib" | "rule-vs-rule";
type Duplicate = { kind: Kind; name: string; files: string[]; message: string };

/**
 * Names declared on purpose in several files, because each holds different data
 * or does a different job. An entry covers exactly the kind and the files it names,
 * so a new file declaring the same name fails the test. Move shared code into
 * `src/lib/` instead of listing it here, and give each entry its reason.
 */
const ALLOWED: { name: string; kind: Kind; files: string[]; reason: string }[] =
  [
    {
      files: ["define.ts", "script-side.ts"],
      kind: "lib-vs-lib",
      name: "FUNCTION_KINDS",
      reason: "a different set of function node kinds in each module",
    },
    {
      files: ["script-types.ts", "typings-data.ts"],
      kind: "lib-vs-lib",
      name: "TYPINGS",
      reason:
        "a source-label function in one module, the generated typings data in the other",
    },
    {
      files: ["noBlockedHttpsHeader.ts", "noBlockedResponseHeader.ts"],
      kind: "rule-vs-rule",
      name: "BLOCKED",
      reason: "a different header list in each rule",
    },
    {
      files: ["noRequestDrivenAccess.ts", "preferUserEventTypeEnum.ts"],
      kind: "rule-vs-rule",
      name: "ENTRY_POINTS",
      reason: "a table in one rule and a set of names in the other",
    },
    {
      files: ["noGlobalShadowing.ts", "noMissingModules.ts"],
      kind: "rule-vs-rule",
      name: "GLOBALS",
      reason:
        "a name-to-module record in one rule and a name list in the other",
    },
    {
      files: [
        "requireServerResponseOptions.ts",
        "requireServerWidgetOptions.ts",
      ],
      kind: "rule-vs-rule",
      name: "REQUIRED",
      reason: "a different required-option table in each rule",
    },
  ];

const unique = (names: string[]) => [...new Set(names)];

/** Every top-level name declared in two modules: two rules, two lib modules, or a rule and a lib module. */
function duplicates(): Duplicate[] {
  const libDeclared = new Map<string, string[]>();
  for (const file of readdirSync(libDir).filter((f) => f.endsWith(".ts"))) {
    const source = readFileSync(join(libDir, file), "utf8");
    for (const name of unique(declared(source, file)))
      libDeclared.set(name, [...(libDeclared.get(name) ?? []), file]);
  }
  const rules = new Map<string, string[]>();
  for (const file of readdirSync(rulesDir).filter((f) => f.endsWith(".ts"))) {
    const source = readFileSync(join(rulesDir, file), "utf8");
    for (const name of unique(declared(source, file)))
      rules.set(name, [...(rules.get(name) ?? []), file]);
  }
  const found: Duplicate[] = [];
  for (const [name, files] of rules) {
    const shared = libDeclared.get(name);
    if (shared)
      found.push({
        files,
        kind: "rule-vs-lib",
        message: `${files.join(", ")} declares ${name}, which is also declared in ${shared.map((f) => `src/lib/${f}`).join(" and ")}: import it (export it there first if it is private)`,
        name,
      });
    if (files.length > 1)
      found.push({
        files,
        kind: "rule-vs-rule",
        message: `${name} is declared in ${files.join(", ")}: move it into src/lib/ (or allow-list it with a reason if each holds different data)`,
        name,
      });
  }
  for (const [name, files] of libDeclared) {
    if (files.length > 1)
      found.push({
        files,
        kind: "lib-vs-lib",
        message: `${name} is declared in ${files.map((f) => `src/lib/${f}`).join(" and ")}: export one and import it in the other (or allow-list it with a reason)`,
        name,
      });
  }
  return found;
}

const sameFiles = (a: string[], b: string[]) =>
  [...a].sort().join() === [...b].sort().join();
const allows = (d: Duplicate) =>
  ALLOWED.some(
    (a) =>
      a.name === d.name && a.kind === d.kind && sameFiles(a.files, d.files),
  );

test("a rule does not redeclare a src/lib name or another rule's top-level name, and lib modules do not repeat each other", () => {
  assert.deepEqual(
    duplicates()
      .filter((d) => !allows(d))
      .map(({ message }) => message),
    [],
  );
});

test("each allow-listed duplicate is still duplicated in exactly its files and has a reason", () => {
  const found = duplicates();
  for (const entry of ALLOWED) {
    assert.ok(entry.reason.length > 0, `${entry.name} needs a reason`);
    assert.ok(
      found.some(
        (d) =>
          d.name === entry.name &&
          d.kind === entry.kind &&
          sameFiles(d.files, entry.files),
      ),
      `${entry.name} is no longer duplicated in ${entry.files.join(", ")}: remove it`,
    );
  }
});
