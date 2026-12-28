import { owasp, type RuleData } from "../../scripts/sources.ts";
import { nodes } from "../facts/nodes.ts";
import { rule } from "../facts/rule.ts";
import { assignedProperty } from "../lib/ast.ts";
import { propertyKeyName } from "../lib/options.ts";

// Tier 0: docs/adr/0005-guessing-rules-are-in-no-preset.md.
// Oracle's OWASP skill: uploads are stored in restricted folders and
// `isOnline: false // Not publicly accessible by default`; its bad example sets
// `fileObj.isOnline = true; // Publicly accessible!`. LOW CONFIDENCE, so no preset
// includes it: public assets legitimately set isOnline.
export const noPublicFileUpload = rule((file, report) => {
  const set = [
    ...nodes(file, "JS_PROPERTY_OBJECT_MEMBER").filter(
      (node) => propertyKeyName(node) === "isOnline",
    ),
    ...nodes(file, "JS_ASSIGNMENT_EXPRESSION").filter(
      (node) => assignedProperty(node) === "isOnline",
    ),
  ];
  for (const node of set) {
    const value = node.children()[1];
    if (
      value?.kind === "JS_BOOLEAN_LITERAL_EXPRESSION" &&
      value.text === "true"
    ) {
      report(
        value,
        "warning",
        "isOnline: true makes the file publicly accessible.",
      );
    }
  }
});

export default {
  cases: [
    ["r-server.js", 2],
    ["noPublicFileUpload-names.js", 1],
  ],
  description: "No `isOnline: true` (public file)",
  preset: { optIn: "public assets legitimately set `isOnline`" },
  sources: [
    owasp("OWASP skill: file upload", "references/07-file-upload-download.md"),
  ],
  tierZero: ["0005-guessing-rules-are-in-no-preset"],
} satisfies RuleData;
