import { help, type RuleData, upgrade } from "../sources.ts";

export default {
  cases: [
    ["requireUserEventTypeEnum.js", 5],
    ["requireUserEventTypeEnum-client.js", 0],
    ["requireUserEventTypeEnum-tagged.js", 0],
    ["requireUserEventTypeEnum-invalid-tag.js", 1],
    ["entry-point-this-parameter.ts", 2],
    ["matrix-this-parameter-es.ts", 2],
    // Missed: an entry point returned under another name.
    ["matrix-renamed-user-event.js", 0],
  ],
  description:
    "Compare a user event's `context.type` with `context.UserEventType` members, not string literals",
  preset: "recommended",
  sources: [upgrade(), help("context.UserEventType", "section_4407992596")],
} satisfies RuleData;
