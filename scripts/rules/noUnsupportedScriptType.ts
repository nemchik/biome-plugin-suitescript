import { acdvs, btonasse, help, type RuleData } from "../sources.ts";

export default {
  cases: [
    ["requireScriptType-empty.js", 1],
    ["requireScriptType-invalid.js", 1],
    ["requireScriptType-unsupported.js", 1],
    ["noUnsupportedScriptType-bank-parser.js", 1],
    ["noUnsupportedScriptType-platform-extension.js", 1],
    ["declared-invalid.js", 1],
    ["noUnsupportedScriptType-library.js", 1],
    ["noUnsupportedScriptType-20.js", 0],
    ["requireScriptType-second-tag.js", 1],
    ["noUnsupportedScriptType-fi.js", 0],
    ["requireScriptType-fi-parser.js", 0],
    ["requireScriptType-promotions.js", 0],
    ["requireScriptType-shipping-partners.js", 0],
    ["requireScriptType-consolidated-rate.js", 0],
    ["requireScriptType-advanced-rev-rec.js", 0],
    ["requireScriptType-web-application.js", 0],
    ["requireScriptType-spa-client.js", 0],
    ["requireScriptType-case.js", 0],
    ["requireScriptType.js", 0],
    ["tags-event-subscriber.js", 0],
    ["tags-ok.js", 0],
    ["lib.ts", 0],
  ],
  description:
    "In a 2.1 file, `@NScriptType` has a value NetSuite accepts (an empty or unknown value is refused on upload, on save and at script record creation, and three values NetSuite lists for plug-ins it does not support in 2.1, `EmailCapturePlugin`, `BankStatementParserPlugin` and `PlatformExtensionPlugin`, are refused on upload and at SDF deploy, verified). A legacy plug-in of one of those three types that still works must be updated, replaced or retired. A plug-in type that needs an account feature is not reported",
  preset: "minimal",
  sources: [
    help("JSDoc tags", "bridgehead_4387808822"),
    help("validation errors", "section_4503568059"),
    acdvs("script-type"),
    btonasse("script-type"),
  ],
  tierZero: [
    "0004-assume-suitescript-2-1-only",
    "0016-minimal-reports-only-verified-unrunnable-files",
  ],
  verifications: [
    "library-load-tags-and-modules",
    "unrunnable-entry-scripts",
    "nscripttype-value-case",
    "sdf-validate-tags",
  ],
} satisfies RuleData;
