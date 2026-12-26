import {
  type AnyJsAstNode,
  ast,
  createMutation,
  factory,
  type JsCallExpression,
  registerDiagnostic,
  type SemanticModel,
} from "@biomejs/runtime/plugin";
import { calledName } from "../lib/ast.ts";
import { dependencies, moduleSource } from "../lib/biome-modules.ts";
import { classify } from "../lib/classify.ts";
import { isDefineCall } from "../lib/define.ts";
import { defineRule } from "../lib/file.ts";
import { callArguments, unquote } from "../lib/options.ts";
import { isModuleRequire } from "../lib/require-calls.ts";
import { builtInNamedWithJs } from "../lib/unknown-modules.ts";

const EXTENSION = /\.js(?=['"]$)/;

/** A web address (`https://...`, `//...`): RequireJS fetches it as written. */
const WEB_ADDRESS = /^['"](?:[a-z][a-z\d+.-]*:)?\/\//i;

/**
 * Whether `call`, a `require` of one name, is RequireJS's: in a SuiteScript file, or inside any
 * `define`. A `define` behind a check (UMD) that names no `N/` module does not make its file
 * SuiteScript, but the `require` inside it is RequireJS's all the same.
 */
const isRequireJs = (call: AnyJsAstNode): boolean =>
  classify(call).isSuiteScript || call.ancestors().some(isDefineCall);

/** The string literals that name the modules a `define` or `require` call lists. */
function calledNames(
  call: JsCallExpression,
  model: SemanticModel,
): AnyJsAstNode[] {
  const args = callArguments(call);
  const given = isDefineCall(call)
    ? args.filter((a) => a.kind === "JS_ARRAY_EXPRESSION")
    : isModuleRequire(call, model)
      ? args.slice(0, 1)
      : [];
  return given
    .flatMap((a) => {
      if (a.kind === "JS_ARRAY_EXPRESSION")
        return a.children()[0]?.children() ?? [];
      return isRequireJs(call) ? a : [];
    })
    .filter((a) => a.kind === "JS_STRING_LITERAL_EXPRESSION");
}

/**
 * The built-in modules named with `.js` in the variable a `define` takes its list from
 * (`define(deps, ...)`). noUnknownModuleDependency reads that list too, and leaves these.
 */
function builtInsInVariable(call: JsCallExpression): AnyJsAstNode[] {
  if (callArguments(call).some((a) => a.kind === "JS_ARRAY_EXPRESSION"))
    return [];
  return dependencies(call).flatMap(({ name, nameNode }) =>
    name && nameNode && builtInNamedWithJs(name) ? nameNode : [],
  );
}

/** The built-in module an `import` or `export ... from` loads by its `.js` name. */
function importedBuiltIn(item: AnyJsAstNode): AnyJsAstNode[] {
  const source = moduleSource(item);
  if (!source || source.typeOnly || source.ambient) return [];
  return builtInNamedWithJs(source.name) ? [source.nameNode] : [];
}

// Module names in a define() or require() call must not carry a `.js` extension.
// ADR 0013, for a file of your own: `warn`, a convention: a `.js` name loads the same module
// as the path without it, in `define` (at upload, script record creation and runtime) and in
// `require([...])` (docs/verification/results/amd-module-loading.md).
// ADR 0013, for a built-in module: `error`, it can silently not load. Of `N/x.js` and `N/x`
// only one had loaded when `require` returned, for ten modules in a RESTlet, and the other had
// given no callback and no error by then; N/error through the global `require` loaded by both
// (docs/verification/results/require-n-module-js-extension.md). So the message says "may". For
// every other built-in module it is unverified, inferred from those. An entry script's own
// `define` list was not tested, nor was a client script. An `import` or
// `export ... from` that loads one is reported too, since its build lists the name in a `define`
// (inferred from the same page, which tested a `define` list).
// A single name loads nothing: `require("x.js")` finds a module only when it was loaded as
// "x.js", and throws "has not been loaded yet" when it was loaded as "x", and the other way round
// (docs/verification/results/require-single-name.md).
// In `recommended` (docs/rule-priority.md) because Oracle's "Custom Module Dependency
// Paths" page (Tier 3) says it of absolute, relative and bundle paths alike: "Don't use file
// extensions in the path." Its table still shows a bundle path with `.js` (C-051).
// A single name is checked only in a SuiteScript file or inside a `define`: elsewhere
// `require("x.js")` is
// Node's, which may need the extension (#317).
// Only the names the call itself lists, and a built-in module's in the variable that a `define`
// takes its list from, never a string deeper in it or in the factory,
// which the fix would change (#302). An `import` of any other module keeps its extension: the
// build reads it.
// The fix is unsafe: every file of a script shares the names, so changing one can break a
// `require("x.js")` in a file this rule can't see, or one built from a variable (#317). That
// holds for a built-in module too: `require("N/x.js")` worked only after that name had loaded,
// and where `N/x.js` had loaded first, `N/x` gave no callback (require-n-module-js-extension.md).
export const noModuleExtensions = defineRule({
  query: ast("JS_CALL_EXPRESSION", "JS_IMPORT", "JS_EXPORT", {
    semantic: true,
  }),
  run(node, { model }) {
    // `define`, `require` or another name a factory gives it: never a member.
    if (node.kind === "JS_CALL_EXPRESSION" && !calledName(node)) return;
    const names =
      node.kind === "JS_CALL_EXPRESSION"
        ? [...calledNames(node, model), ...builtInsInVariable(node)]
        : importedBuiltIn(node);
    for (const name of names) {
      const token = name.token("valueToken");
      if (!token || !EXTENSION.test(token.text) || WEB_ADDRESS.test(token.text))
        continue;
      const mutation = createMutation(name);
      mutation.replaceToken(
        token,
        factory.token("JS_STRING_LITERAL", token.text.replace(EXTENSION, "")),
      );
      const fix = {
        kind: "unsafe",
        message:
          "Remove the .js extension, everywhere the module is named: require() with a single name finds a module only under the name it was loaded with.",
        mutation,
      } as const;
      const builtIn = builtInNamedWithJs(unquote(token.text));
      if (builtIn) {
        registerDiagnostic(
          name,
          "error",
          `Name the built-in module '${builtIn}' without .js: NetSuite may not load '${builtIn}.js', and may give no error.`,
          fix,
        );
      } else {
        registerDiagnostic(
          name,
          "warning",
          "Module name should not include file extension.",
          fix,
        );
      }
    }
  },
});
