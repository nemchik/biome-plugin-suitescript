import type { AnyJsAstNode } from "@biomejs/runtime/plugin";
import { dependencies } from "./biome-modules.ts";
import { scriptSide } from "./script-side.ts";
import { fileComments, suiteScript20Tag } from "./tags.ts";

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

export interface TooNewDependency {
  nameNode: AnyJsAstNode;
  message: string;
}

/**
 * The 2.1-only modules a `define()` call or an `import` loads in a file tagged
 * `@NApiVersion 2.0` or `2.x`, with the message to report. `N/crypto/random` is left
 * alone in a client script.
 */
export function suiteScript21OnlyDependencies(
  node: AnyJsAstNode,
): TooNewDependency[] {
  const deps = dependencies(node).filter(
    (d) =>
      d.name && (SUITESCRIPT_21_ONLY.has(d.name) || d.name === SERVER_21_ONLY),
  );
  if (deps.length === 0) return [];
  const root = [...node.ancestors()].at(-1) ?? node;
  const tag = suiteScript20Tag(fileComments(root));
  if (!tag) return [];
  const client = scriptSide(node) === "client";
  const found: TooNewDependency[] = [];
  for (const { name, nameNode } of deps) {
    if (!nameNode || (name === SERVER_21_ONLY && client)) continue;
    const where = name === SERVER_21_ONLY ? " in server scripts" : "";
    found.push({
      message: `${name} is SuiteScript 2.1 only${where}, but this file is tagged @NApiVersion ${tag.value}`,
      nameNode,
    });
  }
  return found;
}
