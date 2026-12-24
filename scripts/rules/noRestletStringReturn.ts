import { help, type RuleData } from "../sources.ts";

export default {
  cases: [
    ["noRestletStringReturn.js", 3],
    ["noRestletStringReturn-2x.js", 1],
    ["noRestletStringReturn-21.js", 0],
    ["noRestletStringReturn-suitelet.js", 0],
    // An entry point returned, exported or set on `exports` under another name.
    ["entry-point-other-name-restlet.js", 2],
    ["matrix-renamed-restlet.js", 1],
    ["class-members-restlet.js", 1],
  ],
  description:
    "No string returned from a RESTlet entry point in a file tagged `@NApiVersion` 2.0 or 2.x: 2.0 JSON-encodes it again for JSON callers, 2.1 does not",
  preset: "recommended",
  sources: [
    help("String Differences for RESTlet Post Method", "subsect_159526606165"),
  ],
  tierZero: ["0004-assume-suitescript-2-1-only"],
  verifications: ["restlet-string-return"],
} satisfies RuleData;
