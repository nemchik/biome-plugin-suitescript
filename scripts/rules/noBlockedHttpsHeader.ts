import { help, type RuleData } from "../sources.ts";

export default {
  cases: [
    ["r-server.js", 1],
    ["noBlockedHttpsHeader.js", 2],
    ["matrix-split-calls.js", 1],
    ["https-unknown-header-names.js", 1],
    ["traced-calls.js", 1],
    ["traced-calls-named.js", 1],
    ["traced-calls-untraced.js", 0],
    ["traced-calls-own.js", 0],
    ["traced-calls-node.js", 0],
  ],
  description:
    "No header that NetSuite discards from an `https.*` request (`Host`, `Content-Length`, ...)",
  details:
    "Verified for `https.requestSuitelet`, `get`, `request`, `post`, `put` and `delete`; the other methods and the `.promise` forms are unverified. `JSESSIONID`, which Oracle lists, passed through and is not reported. Only an `https` that the file traces to `N/https` is checked, not Node's own or a helper function's parameter of that name.",
  preset: "recommended",
  sources: [help("N/https", "section_4418229131")],
  verifications: [
    "https-blocked-headers",
    "https-get-headers-harmless",
    "https-request-headers-harmless",
    "https-get-headers-host-length",
    "https-request-headers-host-length",
    "https-get-headers-chunked",
    "https-request-headers-chunked",
    "https-post-put-delete-headers",
  ],
} satisfies RuleData;
