import { owasp, type RuleData } from "../sources.ts";

export default {
  cases: [
    ["noRequestDrivenAccess.js", 8],
    ["noRequestDrivenAccess-restlet.js", 6],
    ["noRequestDrivenAccess-invalid-tag.js", 1],
    ["noRequestDrivenAccess-file.js", 5],
    ["request-this-parameter.ts", 1],
    ["matrix-split-calls.js", 1],
    ["matrix-this-parameter.ts", 1],
    // An entry point returned, exported or set on `exports` under another name.
    ["entry-point-other-name-restlet.js", 2],
    ["entry-point-other-name-typed-copy.ts", 1],
    ["matrix-renamed-restlet.js", 1],
    ["matrix-renamed-suitelet.js", 1],
    // Read by destructuring, a quoted key or a copy.
    ["parameter-read-suitelet.js", 2],
  ],
  description:
    "No record, search, query or file picked straight from a Suitelet or RESTlet request, and no `file.create` folder or name taken from it",
  details:
    "Reported when the `type` or `id` comes straight from the request, or is a string built around it, in `record.load`, `submitFields`, `delete`, `search.load`, `file.load`, `file.delete` and others. Searches are saved searches, and `file.create` is checked for its `folder` and `name`.",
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
