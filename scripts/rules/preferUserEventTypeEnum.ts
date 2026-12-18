import { help, type RuleData, upgrade } from "../sources.ts";

export default {
  cases: [
    ["preferUserEventTypeEnum.js", 5],
    ["preferUserEventTypeEnum-client.js", 0],
    ["preferUserEventTypeEnum-tagged.js", 0],
    ["preferUserEventTypeEnum-invalid-tag.js", 1],
  ],
  description:
    "Compare a user event's `context.type` with `context.UserEventType` members, not string literals",
  preset: "all",
  sources: [upgrade(), help("context.UserEventType", "section_4407992596")],
} satisfies RuleData;
