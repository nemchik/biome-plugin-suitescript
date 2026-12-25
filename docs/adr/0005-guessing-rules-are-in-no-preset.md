# Rules that guess are in no preset

A rule that guesses (a heuristic: the claim it reports may itself be false for the code it flags, because it reads names, sees only literals, or cannot tell what the code does) can misfire, and a preset is a promise that its rules are safe to enable together. So `noHardcodedSecrets`, `noLogModule` (now deleted, [ADR 0019](0019-preference-rules-say-why-they-exist.md)), `noClientLog` (it cannot tell a form-level client script deployment from a record-level one, so its claim may be false; moved out of `all` in release 1.0) and the low-confidence rules (`noInsecureCookie`, `noSensitiveBrowserStorage`, `noLocationHeader`, `noPublicFileUpload`, `noSuiteQLSelectStar`, `noSuiteQLSystemNoteJoin`) are in no preset, whatever their source says, and each rule's page says why. `noWeakHash` and `noStackInResponse` were on this list until release 1.0 (see Consequences). This holds even for `noHardcodedSecrets`, where Oracle's own documentation says "Don't hard-code any passwords in scripts".

A rule whose claim is always true, but whose consequence depends on intent, does not guess. `noErrorInstanceof` is the example: a SuiteScriptError always fails `instanceof Error`, and only whether the code meant to catch one is uncertain, so it may sit in a preset.

## Consequences

A consumer enables each of these rules by name. Such a rule may still be written when its source is clear, but not when its sources contradict themselves or when it needs information a static AST cannot provide.

`noWeakHash` leaves this list in release 1.0 because its failure is now verified: it reports exactly the hash-algorithm calls a verification shows reject MD5 or SHA-1 (`crypto.createHash` by enum member or string, `crypto.createHmac` by enum member or string: [crypto-hashalg](../verification/results/crypto-hashalg.md), [crypto-hmac-algorithms](../verification/results/crypto-hmac-algorithms.md), [crypto-api-secret](../verification/results/crypto-api-secret.md); and `certificate.createSigner` with SHA-1, whose `sign()` throws: [certificate-signing](../verification/results/certificate-signing.md)), so it no longer guesses and is an `error` in `recommended` ([ADR 0013](0013-rule-severity-means-it-breaks-or-it-should-not-be-done.md)).

`noStackInResponse` leaves this list in release 1.0: it reads the declared `@NScriptType` (spec #192) and reports only in a file that declares `@NScriptType Suitelet` or `Restlet` (a stack written with `response.write`/`writeLine`, or returned from a RESTlet entry point). Untagged files get nothing, so it no longer guesses and joins `recommended` (#40).

A rule in a preset that matches a method or a property by its name also asks whose object it is on (#384, #390), and is silent in one of two cases:

- When the object is not traced to NetSuite (`tracedObject`). This is the default.
- When the object is surely the project's own (`isOwnObject`): one of its modules, what is read from one, or what a script makes. This is for an object that scripts pass to helper functions, such as a record, a search, a response or a form, where the default would lose most of what the rule finds. One that cannot be traced is still reported. Some of these names only SuiteScript has, such as `findSublistLineWithValue`. Others are ordinary, such as `run().each()` or `response.setHeader()`: what makes those acceptable is that the rule checks SuiteScript code only. `requireCustpagePrefix` goes by a `form`, so it is also silent in a script type that never gets an existing page's, and, where the script type is not known (a library), on a form that `createForm()` visibly makes.

These report a name on any object:

- `noDynamicSuiteQL`, `noWildcardCors` and `noHardcodedAuthPasswords`: a missed security problem costs more than a false report, and their advice mostly holds for other objects too, such as a project's own wrapper around `runSuiteQL` (maintainer's decision, #390).
- `noSuiteQLLimit`: it does not guess, since SuiteQL has no `LIMIT`, whatever object runs the query.
- `noServerLocaleDateString`: a date comes from no module, and only dates have the methods it reports.
