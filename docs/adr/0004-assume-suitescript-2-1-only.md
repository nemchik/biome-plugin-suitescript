# Assume SuiteScript 2.1 only

Oracle is deprecating SuiteScript 1.0, 2.0 and 2.x, and supporting several versions would mean rules, tests and documentation that branch on the version. Every rule, config and document assumes 2.1, and none explains how to override a rule to keep an older version working. Where an Oracle source, an ESLint rule or a Biome rule targets an older version, we do not follow it. Only four classes of rule mention an older version:

- Rules that flag 1.0 leftovers: `noSuiteScript1Api`, `noUntaggedSuiteScript1`.
- Rules that flag a `@NApiVersion` that is not 2.1: `noOldApiVersion`, and the opt-in `requireApiVersion21` (now `preferLibraryApiVersion`, in `strict`, which reports only a library with no tag).
- Rules that flag what a 2.0 or 2.x tag breaks in a file: `noModernSyntaxInSuiteScript20` and `noSuiteScript20SyntaxError` (2.1 syntax under a 2.0 tag), `noSuiteScript21OnlyModule` and `noSuiteScript21OnlyDependency` (a 2.1-only module under a 2.0 tag) and `noRestletStringReturn` (a RESTlet string return whose response changes when the file is retagged 2.1). They exist so a legacy project can upgrade in place ([ADR 0012](0012-1-0-means-a-stable-surface-adoptable-by-a-legacy-project.md)): each reports only in a file tagged 2.0 or 2.x, and its message tells the user to move to 2.1, never how to stay on 2.0.
- `minimal` rules that read the tag only to stay within what was verified, not to support 2.0 or 2.x ([ADR 0016](0016-minimal-reports-only-verified-unrunnable-files.md), "Verified, not claimed"): `noApiCallInDefine` (now `noRefusedModuleScopeCalls`) reports a `record.Type` read and a `runtime.getCurrentScript().getParameter()` in a 2.1 script or a library, not in a 2.0 or 2.x script, where NetSuite accepted them, and `noUnsupportedScriptType` checks only 2.1 files, the only version its values were tested in.

Added for release 1.0 (spec #192): the third class, and the second rule of the first two.

Added for #257 (2026-12-20): the fourth class, and in the third, `noSuiteScript20SyntaxError` and `noSuiteScript21OnlyDependency`, split for `minimal` from `noModernSyntaxInSuiteScript20` and `noSuiteScript21OnlyModule`.
