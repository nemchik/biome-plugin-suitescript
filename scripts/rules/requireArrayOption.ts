import { type RuleData, typings, typingsResult } from "../sources.ts";

export default {
  cases: [["requireArrayOption.js", 4]],
  description:
    "`email.send` `cc`/`bcc` and `recordView.viewItems` `fields` are arrays, not a single value (it throws)",
  preset: "recommended",
  sources: [
    typings("email"),
    typings("commerce/recordView"),
    typingsResult("email-send-recipients"),
    typingsResult("commerce-recordview"),
  ],
  verifications: ["email-send-scalar-cc", "recordview-scalar-fields"],
} satisfies RuleData;
