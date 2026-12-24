import {
  type AnyJsAstNode,
  ast,
  registerDiagnostic,
  type SemanticModel,
} from "@biomejs/runtime/plugin";
import { isReadAsValue } from "../lib/ast.ts";
import { moduleSource } from "../lib/biome-modules.ts";
import { defineRule } from "../lib/file.ts";
import { moduleOfReceiver, typingsOf } from "../lib/module-calls.ts";
import { isTypeScriptSource } from "../lib/typescript-source.ts";

const IGNORED = ["default", "prototype", "constructor", "__esModule"];

/** Whether the code reads an import as a value, not only as a type. */
function isUsedAsValue(binding: AnyJsAstNode, model: SemanticModel): boolean {
  if (binding.kind !== "JS_IDENTIFIER_BINDING") return false;
  const reads = model.asBinding(binding)?.allReads() ?? [];
  return reads.some((read) => isReadAsValue(read.syntax()));
}

// Reading something the type definitions (Tier 2) do not export from an N/ module
// (`record.loadRecord`, or `import { loadRecord } from "N/record"`) gives undefined or
// throws at runtime. The module is
// resolved from the define() or import binding of the receiver. Modules that
// re-export everything are skipped because their exports cannot be listed, and the
// definitions can lag a release, so a member Oracle added recently may be reported.
// ADR 0013: `error`, because a misspelled member is `undefined` when the code runs. For
// the same reason it is in `recommended`, unlike noUnknownOptions and noInvalidEnumMember,
// which wait in `strict` for the definitions to catch up (#305).
// In TypeScript an imported name may be a type (`import { Record } from "N/record"`),
// which the compiler drops, so there only a name the code reads as a value is reported.
export const noUnknownModuleMember = defineRule({
  query: ast("JS_STATIC_MEMBER_EXPRESSION", "JS_IMPORT", { semantic: true }),
  run(node, { filePath, model }) {
    const report = (
      at: AnyJsAstNode,
      module: string | undefined,
      member: string,
    ) => {
      const exports = typingsOf(module)?.exports;
      if (!exports || exports.includes(member) || IGNORED.includes(member))
        return;
      registerDiagnostic(at, "error", `${module} has no export '${member}'.`);
    };
    if (node.kind === "JS_IMPORT") {
      const source = moduleSource(node);
      if (!source || source.typeOnly) return;
      for (const { binding, member } of source.named) {
        if (isTypeScriptSource(filePath) && !isUsedAsValue(binding, model))
          continue;
        report(binding, source.name, member);
      }
      return;
    }
    const [object, member] = node.children();
    if (!object || !member) return;
    report(member, moduleOfReceiver(object, model), member.text);
  },
});
