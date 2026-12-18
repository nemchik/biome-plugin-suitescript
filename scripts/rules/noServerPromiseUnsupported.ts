import { help, type RuleData } from "../sources.ts";

export default {
  cases: [
    ["noServerPromiseUnsupported.js", 7],
    ["noServerPromiseUnsupported-mapreduce.js", 1],
    ["noServerPromiseUnsupported-userevent.js", 1],
    ["noServerPromiseUnsupported-client.js", 0],
    ["noServerPromiseUnsupported-library.js", 0],
  ],
  description:
    "No `<module>.<function>.promise()` in a server script where the server has no such member (`file.load.promise`, `render.xmlToPdf.promise`, `https.createSecretKey.promise`): it throws a TypeError. Which functions have one is the server's own list, not Oracle's, verified for module-level functions in RESTlet, Suitelet, Scheduled and Map/Reduce scripts, identical in all four (other server script types extrapolated (unverified), C-043, and still reported): `N/record`, `N/email`, `N/action`, `N/dataset` and others work, `N/dataStore`'s module-level functions have none; methods of returned objects (a `dataStore` collection's, `Record.save`) are unverified and not reported, nor are modules the list does not cover",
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
