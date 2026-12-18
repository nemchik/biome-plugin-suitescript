import { owasp, type RuleData } from "../sources.ts";

export default {
  cases: [
    ["noRequestDrivenAccess.js", 8],
    ["noRequestDrivenAccess-restlet.js", 4],
    ["noRequestDrivenAccess-invalid-tag.js", 1],
    ["noRequestDrivenAccess-file.js", 5],
  ],
  description:
    "No record, saved search, query or file picked by a `type` or `id` straight from a Suitelet or RESTlet request, or a string built around it (`record.load`, `submitFields`, `delete`, `search.load`, `file.load`, `file.delete` and others), and no `file.create` `folder` or `name` taken from it",
  preset: {
    optIn:
      "it cannot see a check made elsewhere (an ownership test, the caller's role, the deployment's audience)",
  },
  sources: [
    owasp(),
    owasp("OWASP skill: access control", "references/04-access-control.md"),
    owasp(
      "OWASP skill: file handling",
      "references/07-file-upload-download.md",
    ),
    owasp("OWASP skill: API security", "references/08-api-restlet-security.md"),
    owasp("OWASP skill: quick reference", "quick-reference.md"),
  ],
  verifications: ["file-create-name-traversal"],
} satisfies RuleData;
