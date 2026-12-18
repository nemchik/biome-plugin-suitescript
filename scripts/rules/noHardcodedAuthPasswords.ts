import { help, type RuleData } from "../sources.ts";

export default {
  cases: [["r-server.js", 2]],
  description:
    "No string literal passed as a password to `auth.changePassword`/`changeEmail`",
  preset: "recommended",
  sources: [
    help("security considerations", "chapter_159804448843"),
    help("auth.changePassword", "section_4298157647"),
  ],
} satisfies RuleData;
