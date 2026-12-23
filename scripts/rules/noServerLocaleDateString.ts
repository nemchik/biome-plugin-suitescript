import { help, type RuleData, typings } from "../sources.ts";

export default {
  cases: [
    ["noServerLocaleDateString.js", 5],
    ["noServerLocaleDateString-client.js", 0],
  ],
  description:
    "No `toLocaleDateString`, `toLocaleTimeString` or `toLocaleString` on a `Date` in a server script without a `timeZone` option",
  details:
    "It renders in the server's time zone, not the user's preference, also for a `Date` from `format.parse` with a `timezone` (verified). Use `N/format`.",
  preset: "recommended",
  sources: [
    help(
      "Formats for Converting Dates to Local Date Strings",
      "subsect_159526522746",
    ),
    typings("format"),
  ],
  verifications: [
    "date-locale-string",
    "server-locale-date",
    "server-locale-timezone",
    "format-parse-timezone",
    "format-parse-locale-methods",
  ],
} satisfies RuleData;
