import { help, type RuleData, upgrade } from "../sources.ts";

export default {
  cases: [
    ["requireUserEventTypeEnum.js", 5],
    ["requireUserEventTypeEnum-client.js", 0],
    ["requireUserEventTypeEnum-tagged.js", 0],
    ["requireUserEventTypeEnum-invalid-tag.js", 1],
    ["entry-point-this-parameter.ts", 2],
    ["matrix-this-parameter-es.ts", 2],
    // An entry point returned, exported or set on `exports` under another name.
    ["entry-point-other-name-es.js", 1],
    ["entry-point-other-name-untagged.js", 2],
    ["matrix-renamed-user-event.js", 1],
    // Read by destructuring, a quoted key or a copy.
    ["parameter-read-user-event.js", 4],
    ["entry-point-other-name-outside.js", 1],
    ["entry-point-own-name-dispatch-ue.js", 1],
  ],
  description:
    "Compare a user event's `context.type` with `context.UserEventType` members, not string literals",
  preset: "recommended",
  sources: [upgrade(), help("context.UserEventType", "section_4407992596")],
} satisfies RuleData;
