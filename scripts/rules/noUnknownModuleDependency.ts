import { acdvs, btonasse, help, type RuleData, typings } from "../sources.ts";

export default {
  cases: [
    ["minimal-second-define.js", 0],
    ["noInvalidModules-types.js", 1],
    ["types-module.js", 1],
    ["bad.js", 1],
    ["es.ts", 0],
    ["noInvalidModules-types.ts", 0],
    ["good.js", 0],
    ["plugins-module-suitelet.js", 1],
    ["plugins-module-customgl.js", 1],
    ["plugins-module-library.js", 1],
    ["plugins-module-bogus.js", 1],
    ["plugins-module-require.js", 0],
  ],
  description:
    "A file's first `define` has no `N/types`, `N/plugins/*` or `N/` module that does not exist as a dependency (NetSuite refuses the script record, client scripts included, and a library throws MODULE_DOES_NOT_EXIST as it loads, verified). The `N/plugins/*` modules the type definitions declare are reported in plug-ins too: a running Custom GL Lines plug-in that lists `N/plugins/glPlugin` fails to load (verified; feature dependence was ruled out: Custom GL Lines and Server SuiteScript were enabled). A module counts as existing when the type definitions declare it or Oracle's \"SuiteScript 2.1 Modules\" list documents it; that the list is complete is an assumption (ADR 0016), so if the rule reports a real module that NetSuite loads, open an issue so it can be added",
  preset: "minimal",
  sources: [
    typings("types"),
    help("SuiteScript 2.1 Modules", "chapter_4220488571"),
    acdvs("no-invalid-modules"),
    btonasse("no-invalid-modules"),
  ],
  splitFrom: "noInvalidModules",
  tierZero: ["0016-minimal-reports-only-verified-unrunnable-files"],
  verifications: [
    "library-load-tags-and-modules",
    "unrunnable-entry-scripts",
    "n-types-load",
    "n-plugins-modules",
  ],
} satisfies RuleData;
