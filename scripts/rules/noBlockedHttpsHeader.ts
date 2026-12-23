import { help, type RuleData } from "../sources.ts";

export default {
  cases: [
    ["r-server.js", 1],
    ["noBlockedHttpsHeader.js", 2],
    // Missed: a call split over lines (#323).
    ["matrix-split-calls.js", 0],
  ],
  description:
    "No header that NetSuite discards from an `https.*` request (`Host`, `Content-Length`, ...)",
  details:
    "Verified for `https.requestSuitelet`, `get`, `request`, `post`, `put` and `delete`; the other methods and the `.promise` forms are unverified. `JSESSIONID`, which Oracle lists, passed through and is not reported.",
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
