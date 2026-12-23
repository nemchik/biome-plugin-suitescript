import { help, type RuleData } from "../sources.ts";

export default {
  cases: [
    ["noUnsupportedServerPromise.js", 7],
    ["noUnsupportedServerPromise-mapreduce.js", 1],
    ["noUnsupportedServerPromise-userevent.js", 1],
    ["noUnsupportedServerPromise-client.js", 0],
    ["noUnsupportedServerPromise-library.js", 0],
    ["messages-split-calls.js", 1],
  ],
  description:
    "No `<module>.<function>.promise()` in a server script where the server has no such member (`file.load.promise`): it throws a TypeError",
  details: [
    "Other examples are `render.xmlToPdf.promise` and `https.createSecretKey.promise`. `N/record`, `N/email`, `N/action`, `N/dataset` and others work; `N/dataStore`'s module-level functions have none.",
    "Which functions have one is the server's own list, not Oracle's. It is verified for module-level functions in RESTlet, Suitelet, Scheduled and Map/Reduce scripts, and identical in all four. Other server script types are extrapolated (unverified, C-043) and still reported.",
    "Methods of returned objects (a `dataStore` collection's, `Record.save`) are unverified and not reported, nor are modules the list does not cover.",
  ].join("\n\n"),
  preset: "recommended",
  sources: [
    help("Promises in SuiteScript 2.1 Server Scripts", "subsect_24165317531"),
  ],
  verifications: [
    "server-promise-members",
    "server-promise-members-suitelet",
    "server-promise-members-scheduled",
    "server-promise-members-mapreduce",
    "server-promises-other-modules",
    "server-promises",
    "server-promises-record",
    "server-promises-modules",
  ],
} satisfies RuleData;
