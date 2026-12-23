import { owasp, type RuleData } from "../sources.ts";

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
