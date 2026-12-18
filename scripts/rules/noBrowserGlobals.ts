import { help, type RuleData, safe } from "../sources.ts";

export default {
  cases: [
    ["declared-server.js", 1],
    ["noBrowserGlobals-server.js", 14],
  ],
  description:
    "No browser or Node global that does not exist in server scripts (`document`, `window`, `fetch`, `btoa`, `Buffer`, `TextEncoder`, `DOMParser`, `setTimeout` and others, verified), pointing to the `N/` replacement (`N/https`, `N/encode`, `N/xml`, `N/task`) where there is one",
  example: "side-server.js",
  preset: "recommended",
  sources: [safe(), help("FAQ", "chapter_N3917921")],
} satisfies RuleData;
