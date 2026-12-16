import { ast, defineRule, registerDiagnostic } from "@biomejs/runtime/plugin";
import { dependencies } from "../lib/biome-modules.ts";
import { scriptSide } from "../lib/script-side.ts";
import { fileComments, findTag, suiteScript20Tag } from "../lib/tags.ts";

// Tier 3 (Oracle help, "SuiteScript 2.1 Modules", chapter_4220488571, "Supported Script
// Types" column): N/dataStore, N/documentCapture, N/llm, N/machineTranslation and N/pgp
// are "SuiteScript 2.1 only", and N/crypto/random is for "Client and server scripts;
// server scripts support SuiteScript 2.1 only". The table's footnote: "If you include a
// module in a script that is not a supported script type, an execution error will occur."
// The code fails, so the rule is `error` (ADR 0013). It reports only files tagged
// `@NApiVersion 2.0` or `2.x` (`2.X` counts): in a 2.1 file the module is fine. Tier 0,
// ADR 0004 assumes 2.1 only; like noOldApiVersion, this rule exists to flag what a 2.0
// tag breaks. N/crypto/random is left alone in a client script (tagged
// `@NScriptType ClientScript`, or inferred from its entry points).
// Verified by hand for N/pgp and N/crypto/random in a 2.0 Suitelet
// (docs/verification/results/suitescript-2-1-only-modules.md): NetSuite refuses to create
// the script record (MODULE_DOES_NOT_EXIST). The other four rest on the module table
// alone (unverified).
const SUITESCRIPT_21_ONLY = new Set([
  "N/dataStore",
  "N/documentCapture",
  "N/llm",
  "N/machineTranslation",
  "N/pgp",
]);
const SERVER_21_ONLY = "N/crypto/random";

export const noSuiteScript21OnlyModule = defineRule({
  query: ast("JS_CALL_EXPRESSION", "JS_IMPORT"),
  run(node) {
    const deps = dependencies(node).filter(
      (d) =>
        d.name &&
        (SUITESCRIPT_21_ONLY.has(d.name) || d.name === SERVER_21_ONLY),
    );
    if (deps.length === 0) return;
    const root = [...node.ancestors()].at(-1) ?? node;
    const comments = fileComments(root);
    const tag = suiteScript20Tag(comments);
    if (!tag) return;
    const client =
      findTag(comments, "NScriptType")?.value?.toLowerCase() ===
        "clientscript" || scriptSide(node) === "client";
    for (const { name, nameNode } of deps) {
      if (!nameNode || (name === SERVER_21_ONLY && client)) continue;
      const where = name === SERVER_21_ONLY ? " in server scripts" : "";
      registerDiagnostic(
        nameNode,
        "error",
        `${name} is SuiteScript 2.1 only${where}, but this file is tagged @NApiVersion ${tag.value}; change the tag to 2.1.`,
      );
    }
  },
});
