import {
  type AnyJsAstNode,
  ast,
  createMutation,
  defineRule,
  factory,
  registerDiagnostic,
} from "@biomejs/runtime/plugin";
import { classify } from "../lib/classify.ts";
import { isDefineCall } from "../lib/define.ts";
import { callArguments } from "../lib/options.ts";
import { isModuleRequire } from "../lib/require-calls.ts";

const EXTENSION = /\.js(?=['"]$)/;

/** A web address (`https://...`, `//...`): RequireJS fetches it as written. */
const WEB_ADDRESS = /^['"](?:[a-z][a-z\d+.-]*:)?\/\//i;

/**
 * Whether `call` is in SuiteScript code, or in a `define` with no dependency list, which
 * `isSuiteScript` does not count.
 */
const inSuiteScript = (call: AnyJsAstNode): boolean =>
  classify(call).isSuiteScript || call.ancestors().some(isDefineCall);

// Module names in a define() or require() call must not carry a `.js` extension.
// ADR 0013: `warn`, a convention: a `.js` name loads the same module as the path without
// it, in `define` (at upload, script record creation and runtime) and in `require([...])`
// (docs/verification/results/amd-module-loading.md). That is a file: of `N/x.js` and `N/x`, a
// built-in module, only one had loaded when `require` returned, for ten modules in a RESTlet, and
// the other had given no callback and no error by then; N/error through the global `require` loaded
// by both (docs/verification/results/require-n-module-js-extension.md). A single name loads nothing:
// `require("x.js")` finds a module only when it was loaded as "x.js", and throws "has not been
// loaded yet" when it was loaded as "x", and the other way round
// (docs/verification/results/require-single-name.md).
// In `recommended` (docs/rule-priority.md) because Oracle's "Custom Module Dependency
// Paths" page (Tier 3) says it of absolute, relative and bundle paths alike: "Don't use file
// extensions in the path." Its table still shows a bundle path with `.js` (C-051).
// A single name is checked only in SuiteScript code: elsewhere `require("x.js")` is
// Node's, which may need the extension (#317).
// Only the names the call itself lists, never a string deeper in it or in the factory,
// which the fix would change (#302). `import` keeps its extension: the build reads it.
// The fix is unsafe: every file of a script shares the names, so changing one can break a
// `require("x.js")` in a file this rule can't see, or one built from a variable (#317).
export const noModuleExtensions = defineRule({
  query: ast("JS_CALL_EXPRESSION", { semantic: true }),
  run(node, { model }) {
    const args = callArguments(node);
    const given = isDefineCall(node)
      ? args.filter((a) => a.kind === "JS_ARRAY_EXPRESSION")
      : isModuleRequire(node, model)
        ? args.slice(0, 1)
        : [];
    const names = given.flatMap((a) => {
      if (a.kind === "JS_ARRAY_EXPRESSION")
        return a.children()[0]?.children() ?? [];
      return inSuiteScript(node) ? a : [];
    });
    for (const name of names) {
      if (name.kind !== "JS_STRING_LITERAL_EXPRESSION") continue;
      const token = name.token("valueToken");
      if (!token || !EXTENSION.test(token.text) || WEB_ADDRESS.test(token.text))
        continue;
      const mutation = createMutation(name);
      mutation.replaceToken(
        token,
        factory.token("JS_STRING_LITERAL", token.text.replace(EXTENSION, "")),
      );
      registerDiagnostic(
        name,
        "warning",
        "Module name should not include file extension.",
        {
          kind: "unsafe",
          message:
            "Remove the .js extension, everywhere the module is named: require() with a single name finds a module only under the name it was loaded with.",
          mutation,
        },
      );
    }
  },
});
