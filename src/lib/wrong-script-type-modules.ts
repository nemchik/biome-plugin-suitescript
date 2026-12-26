import type { AnyJsAstNode } from "@biomejs/runtime/plugin";
import { fileRoot } from "./ast.ts";
import {
  dependencies,
  hasModuleSyntax,
  isCompiledDependency,
  moduleSource,
} from "./biome-modules.ts";
import {
  type Classification,
  classify,
  fileReturnedNames,
} from "./classify.ts";
import { inferScriptType } from "./inference.ts";
import {
  misplacedModule,
  sideOf,
  unsupportedModule,
} from "./module-script-types.ts";
import { callArguments } from "./options.ts";
import type { SplitFinding } from "./split.ts";
import { fileComments, isTagged21 } from "./tags.ts";
import { isTypeScriptSource } from "./typescript-source.ts";

/**
 * A module the script type does not support: noWrongScriptTypeModules', or
 * noUnsupportedModuleInCustomTool's when unrunnable.
 */
export interface WrongModule extends SplitFinding {
  node: AnyJsAstNode;
  message: string;
}

/**
 * Whether what `node` loads is in the list of the `define` NetSuite runs, in the shape that
 * was tested: `define([...], factory)` with the array written in the call, the file's first
 * `define` and a top-level statement, whatever the factory is; or, in an ES module with no
 * `define`, an import that its build puts in that array (isCompiledDependency). In a file with
 * both `define` and `import` or `export`, neither counts: the build nests the file's `define`
 * in its own, which was not tested in a tool.
 */
function isInDefineList(
  node: AnyJsAstNode,
  file: Classification,
  filePath: string,
): boolean {
  if (node.kind === "JS_CALL_EXPRESSION") {
    const args = callArguments(node);
    return (
      file.scriptDefine &&
      args.length === 2 &&
      args[0]?.kind === "JS_ARRAY_EXPRESSION" &&
      // Above it: its statement, the list of top-level items and the root.
      node.parent?.kind === "JS_EXPRESSION_STATEMENT" &&
      node.ancestors().length === 3 &&
      !hasModuleSyntax(fileRoot(node))
    );
  }
  const source = moduleSource(node);
  return (
    !!source &&
    file.esScript &&
    isCompiledDependency(source, isTypeScriptSource(filePath))
  );
}

/**
 * The modules a `define()` call or an `import` loads that the file's script type, declared
 * or implied, does not support, with the message to report. Unrunnable: `N/llm` and
 * `N/sftp` in the `define()` list of a 2.1 script with `@NScriptType CustomTool`, since a call
 * of the tool fails while NetSuite loads its modules
 * (docs/verification/results/custom-tool-modules.md). That page's factory was inline. For any
 * other, the failure is inferred from it and from define-list-any-factory.md, where NetSuite
 * loaded a Suitelet's list whatever the factory was. Not, since none was tested: another
 * `@NApiVersion`; a list held in a variable, which is found by the variable's name; a named, a
 * second or a nested `define`; a `define` or an import in a file with both; an import a
 * compiler may drop; and any other module or script type.
 */
export function wrongScriptTypeModules(
  node: AnyJsAstNode,
  filePath: string,
): WrongModule[] {
  const deps = dependencies(node);
  if (deps.length === 0) return [];
  const file = classify(node);
  // A `define` given its factory by name is outside it, so what the factory returns is asked here.
  const names =
    !file.scriptTypes && file.firstDefine ? fileReturnedNames(node) : undefined;
  const types = file.scriptTypes ?? (names && inferScriptType(names))?.types;
  if (!types) return [];
  const side = sideOf(types);
  const single = types.length === 1 ? types[0]?.name : undefined;
  const found: WrongModule[] = [];
  for (const { name, nameNode } of deps) {
    if (!name || !nameNode) continue;
    const misplaced = side && misplacedModule(side, name);
    const unsupported =
      misplaced || !single ? undefined : unsupportedModule(single, name);
    const message = misplaced || unsupported;
    if (!message) continue;
    found.push({
      message,
      node: nameNode,
      unrunnable:
        !!unsupported &&
        file.declaredType?.name === "CustomTool" &&
        isTagged21(fileComments(node)) &&
        isInDefineList(node, file, filePath),
    });
  }
  return found;
}
