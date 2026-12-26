import type { AnyJsAstNode } from "@biomejs/runtime/plugin";
import {
  dependencies,
  isCompiledDependency,
  moduleSource,
} from "./biome-modules.ts";
import { classify } from "./classify.ts";
import type { SplitFinding } from "./split.ts";
import { fileComments, suiteScript20Tag } from "./tags.ts";
import { isTypeScriptSource } from "./typescript-source.ts";

// Tier 3 (Oracle help, "SuiteScript 2.1 Modules", chapter_4220488571, "Supported Script
// Types" column): these are "SuiteScript 2.1 only", and N/crypto/random is for "Client
// and server scripts; server scripts support SuiteScript 2.1 only".
const SUITESCRIPT_21_ONLY = new Set([
  "N/dataStore",
  "N/documentCapture",
  "N/llm",
  "N/machineTranslation",
  "N/pgp",
]);
const SERVER_21_ONLY = "N/crypto/random";

/**
 * A 2.1-only module loaded in a 2.0 or 2.x file: noSuiteScript21OnlyModule's, or
 * noSuiteScript21OnlyDependency's when unrunnable.
 */
export interface TooNewDependency extends SplitFinding {
  node: AnyJsAstNode;
  message: string;
}

/**
 * The 2.1-only modules a `define()` call, an `import` or an `export ... from` loads in
 * a file tagged `@NApiVersion 2.0` or `2.x`, with the message to report.
 * `N/crypto/random` is left alone in a client script. Unrunnable as a dependency of the
 * first `define` of a server script with `@NScriptType`: NetSuite refuses its script
 * record (docs/verification/results/suitescript-2-1-only-modules.md,
 * unrunnable-entry-scripts.md, eighth round). The factory may have any form: under 2.0 an inline
 * one and one given by name were tested, with `N/llm` (define-list-any-factory.md), and the rest
 * is inferred from those. Unrunnable too as an import or re-export of an ES module source of
 * such a script that its build lists as a `define` dependency (isCompiledDependency: in
 * TypeScript only a side-effect import or an `export *`, since a compiler drops an import
 * whose bindings are used only as types). Other imports and re-exports, libraries, client
 * scripts, scripts with an implied type and a second `define` are not. An `import type` or
 * `export type` is not reported: it loads nothing (`erased`). Nor is anything in an ambient
 * block.
 */
export function suiteScript21OnlyDependencies(
  node: AnyJsAstNode,
  filePath: string,
): TooNewDependency[] {
  const source = moduleSource(node);
  if (source?.ambient) return [];
  const reexport =
    node.kind === "JS_EXPORT" && source && !source.erased ? [source] : [];
  const deps = [...dependencies(node), ...reexport].filter(
    (d) =>
      d.name && (SUITESCRIPT_21_ONLY.has(d.name) || d.name === SERVER_21_ONLY),
  );
  if (deps.length === 0) return [];
  const tag = suiteScript20Tag(fileComments(node));
  if (!tag) return [];
  const file = classify(node);
  const client = file.side === "client";
  const unrunnable = source
    ? !!file.declaredServerType &&
      file.esScript &&
      isCompiledDependency(source, isTypeScriptSource(filePath))
    : file.serverScriptDefine;
  const found: TooNewDependency[] = [];
  for (const { name, nameNode } of deps) {
    if (!nameNode || (name === SERVER_21_ONLY && client)) continue;
    const where = name === SERVER_21_ONLY ? " in server scripts" : "";
    found.push({
      message: `${name} is SuiteScript 2.1 only${where}, but this file is tagged @NApiVersion ${tag.value}`,
      node: nameNode,
      unrunnable,
    });
  }
  return found;
}
