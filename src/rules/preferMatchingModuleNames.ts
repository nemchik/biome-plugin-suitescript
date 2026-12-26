import { ast, registerDiagnostic } from "@biomejs/runtime/plugin";
import { dependencies } from "../lib/biome-modules.ts";
import { pairs, parseNamedDefine } from "../lib/define.ts";
import { defineRule } from "../lib/file.ts";
import { MODULES } from "../lib/modules.ts";

const identifierOf = (name: string | undefined): string | undefined =>
  name && Object.hasOwn(MODULES, name) ? MODULES[name] : undefined;

// Conventional identifiers: N/record -> record, N/ui/serverWidget -> serverWidget.
// One leading underscore is accepted: Biome's fix for an unused parameter adds it
// (noUnusedFunctionParameters), and `N/record -> _record` still names the module.
// An `import type` is left alone: it does not name the loaded module, and beside a
// `define` its name can need to differ: `(record: typeof record)` refers to itself (TS2502).
// A factory given by name is followed only when its name can hold nothing else
// (parseNamedDefine). One in parentheses, wrapped in a call or a UMD wrapper's parameter is not.
// A preference (Tier 4): `warn`, in `strict`, with its reason in
// docs/adr/0019-preference-rules-say-why-they-exist.md.
export const preferMatchingModuleNames = defineRule({
  query: ast("JS_CALL_EXPRESSION", "JS_IMPORT"),
  run(node) {
    const loaded = dependencies(node);
    // Following a name reads the whole file, so only for a list that names a module.
    const named =
      node.kind === "JS_CALL_EXPRESSION" &&
      loaded.some(({ name }) => identifierOf(name))
        ? parseNamedDefine(node)
        : undefined;
    for (const { name, param } of named ? pairs(named) : loaded) {
      const expected = identifierOf(name);
      if (
        expected &&
        param &&
        param.text !== expected &&
        param.text !== `_${expected}`
      ) {
        registerDiagnostic(
          param,
          "warning",
          `Identifier for ${name} should be '${expected}'.`,
        );
      }
    }
  },
});
