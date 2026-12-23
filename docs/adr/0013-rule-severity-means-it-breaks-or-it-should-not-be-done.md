# A rule's severity says whether the code breaks or only should not be done

Every rule has one fixed level, and a consumer cannot change it: Biome does not let a consumer set a plugin rule's level or drop one rule from a preset (tested on Biome 2.6.10; the request is on [biomejs/biome#11420](https://github.com/biomejs/biome/issues/11420)). So the level has to mean the same thing on every rule, or a consumer cannot decide what blocks their CI without reading each rule's page. The sources rate their own items on different scales, and some of those ratings are claims a verification has since disproved, so the model below adapts their wording and lets verification decide.

## Decision

- **`error`: the code fails or breaks.** It throws, fails on upload or deploy, or silently does nothing or the wrong thing (a discarded header, ignored log output, an `each` that stops after one result, a check that is never true). This is the upgrade skill's Critical, "must fix before deployment", and High, "likely bugs if not fixed". A check counts only when it is never true for anything it can see: `noErrorInstanceof` is `warn`, because `e instanceof Error` is never true for a SuiteScriptError, but a `catch` can also see a plain JavaScript error, for which the check is right.
- **`warn`: the code works but is a bad idea, not idiomatic, or a style choice.** This is the upgrade skill's Medium, "code will work but is not idiomatic SS2.1", and Low, "style improvements".
- **Security rules follow the OWASP skill's levels.** Critical ("Exploitable immediately") and High ("Significant risk requiring prompt remediation") are `error`; Medium and Low are `warn`. Whether a security rule is in a preset at all still follows [ADR 0005](0005-guessing-rules-are-in-no-preset.md): a rule that guesses is in no preset, whatever its level.
- **Verification decides.** A verification is proof: it settles which bucket a rule is in, and overrides every source's claim about the platform, including where a skill rates its own item against its own definitions. A rule whose failure has never been verified keeps its level, marked unverified, until a probe settles it.
- **Only `error` and `warn`.** `info` could never fail a consumer's CI, and a consumer cannot raise it, so no rule uses it.
- **No generated rules.** The `generate module-vars` command is removed before 1.0, and no rule is generated per project. This supersedes the generator clause of [ADR 0002](0002-options-are-separate-rules.md); its separate-rules clause stands.
- **Style rules are in `all`, not `recommended`.** A consumer cannot drop one rule from a preset, so a rule that enforces only a style (a naming or logging convention) would force that style on everyone who adopts `recommended`.

## Consequences

- Each existing rule is re-levelled to this model, with its reason in its source comment. A rule whose level depends on a verification waits for it.
- After 1.0, raising a rule from `warn` to `error` is a minor release ([ADR 0012](0012-1-0-means-a-stable-surface-adoptable-by-a-legacy-project.md)), and the CHANGELOG names it.
- A consumer who wants a different selection skips the presets and lists rules one by one (the README explains how). They still cannot change a rule's level.
- If Biome ships configurable plugin rule levels, "only `error` and `warn`" and the preset limits can be revisited.

## Amendment (2026-12-22, #306)

"Style rules are in `all`" (the preset is named `strict` from 2.0) now covers only **preference rules** ([ADR 0019](0019-preference-rules-say-why-they-exist.md)). A naming or logging convention that Oracle states as a requirement is not a preference. Where each `warn` goes is stated in [rule-priority.md](../rule-priority.md#severity-and-presets).

## Amendment (2026-12-22, #309): a rule may report at two levels

"Every rule has one fixed level" means a level a consumer cannot change. Four rules report some findings as `error` and others as `warn`, each at the level this ADR gives that finding:

- `noMissingModules`: `error` for `N/crypto`, whose use throws, and `warn` for `N/log` and `N/util`, which work as globals (spec #305).
- `noDeprecatedMember`: `error` for an option a verification shows NetSuite rejects, and `warn` for every other deprecation.
- `requireApiVersion` and `requireScriptType`: `error` for a second tag in a block whose value differs from the first, and `warn` for one that repeats it.

Since #361 a fifth does: `noModuleExtensions` is `error` for a built-in module's `.js` name and `warn` for a file of your own, which loads by either name. Ten built-in modules were tried under both names in a RESTlet, and only one of the two had loaded when `require` returned, without an error for the other ([require-n-module-js-extension](../verification/results/require-n-module-js-extension.md)). That the other modules do the same is inferred. The one exception seen is `N/error` through the global `require`, which loaded by both names, as the same object; its `.js` name is an `error` all the same.

The list of rules shows such a rule as `error`.

## Amendment (2026-12-22, #317)

"Only `error` and `warn`" covers this plugin's own rules, whose level a consumer cannot change. A consumer can set the level of a native Biome rule, so one that the configs turn on, such as `noSecrets`, may stay at Biome's default level, even `info`.
