import { ast, defineRule, registerDiagnostic } from "@biomejs/runtime/plugin";
import { dependencies } from "../lib/biome-modules.ts";
import { classify } from "../lib/classify.ts";
import {
  misplacedModule,
  sideOf,
  unsupportedModule,
} from "../lib/module-script-types.ts";

// Loading a client-only module in a server script (or the reverse), or a module
// a script type does not support, fails at runtime. The type is the declared
// @NScriptType, or, in a file without a valid one, the type the returned entry
// points imply, so untagged libraries and uninferable modules are never flagged.
// The lists follow Oracle's "Supported Script Types" table, except N/ui/message,
// which the table marks client-only but which server scripts load to build the
// message that Form.addPageInitMessage shows (see module-script-types.ts).
export const noWrongScriptTypeModules = defineRule({
  query: ast("JS_CALL_EXPRESSION", "JS_IMPORT"),
  run(node) {
    const deps = dependencies(node);
    if (deps.length === 0) return;
    const types = classify(node).scriptTypes;
    if (!types) return;
    const side = sideOf(types);
    const single = types.length === 1 ? types[0]?.name : undefined;
    for (const { name, nameNode } of deps) {
      const message =
        name &&
        ((side && misplacedModule(side, name)) ||
          (single && unsupportedModule(single, name)));
      if (message && nameNode) registerDiagnostic(nameNode, "error", message);
    }
  },
});
