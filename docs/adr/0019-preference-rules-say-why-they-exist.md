# Preference rules are in `strict` only, and each says why it exists

Some rules ask for a style that no source requires, and the code works either way. That is a fair thing to offer and a poor thing to impose: a consumer cannot drop one rule from a preset ([ADR 0013](0013-rule-severity-means-it-breaks-or-it-should-not-be-done.md)), and one who isn't told the reason cannot judge whether to keep it.

## Decision

- **Named, levelled and placed alike.** A **preference rule** (see the [glossary](../../GLOSSARY.md)) is named `prefer...`, is `warn`, and is in `strict` only. A rule for something Oracle requires is not a preference, so it is never named `prefer...` ([rule names](../rule-priority.md#rule-names)).
- **A written reason.** Each preference rule has a short section under [Preference rules](#preference-rules), and its page links to it. A preference we can't give a reason for is not shipped.
- **No opposite pairs.** We don't ship two rules that ask for opposite styles. Where sources disagree, the source tiers pick the side ([rule-priority.md](../rule-priority.md#source-tiers)).

The last point supersedes [ADR 0006](0006-suitescript-globals-have-two-opposite-loading-styles.md), which had a pair of rules each for `log` and `util`. Both are globals (C-001 in [contradictions.md](../verification/contradictions.md)), so code runs without loading `N/log` or `N/util`. Oracle's upgrade skill still recommends loading `N/log`, because it "makes dependencies clearer", and the SAFE guide says you "MUST import" it. Oracle's documentation says only that you don't need to load either module, not that you shouldn't. We apply the same recommendation to `N/util`. So 2.0 has one answer, load the module: `noMissingModules` reports a file that doesn't, and `requireLogModule`, `requireUtilModule`, `noLogModule` and `noUtilModule` are deleted. The rule is in `recommended`, its `N/util` half included, although no source asks for `N/util`: the spec for 2.0 (#305) places it there.

## Considered Options

- **Offer both styles and let the consumer pick** (ADR 0006). Dropped: one rule of each pair advised against what the higher-ranked sources recommend, and a consumer who enabled both got a warning on every module.

## Preference rules

One section per rule, headed with the rule's name: what it asks for, why, and when to leave it off. `test/rule-names.test.ts` fails for a `prefer...` rule without one.

### preferLibraryApiVersion

- **Asks for:** an `@NApiVersion` tag on a library, a module that is not a script.
- **Why:** Oracle makes the tag optional there and says it "can be used to prevent compatibility issues if a script that references your custom module uses another SuiteScript version" ([JSDoc tags](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/bridgehead_4387808822.html)). The tag says which version the code was written for, so a reader, and the rules that check a file against its tag, don't have to guess. Oracle expects to remove 2.0 and 2.x in 2028.2, and a tag shows whether a library has been moved to 2.1.
- **Leave it off when:** you don't need each file to say its version, for example because every script and library is already 2.1. The tag changes nothing at run time: the script that loads a library picks its engine, whatever the library's own tag says ([engine-untagged](../verification/results/engine-untagged.md), [engine-module-under-2-0-entry](../verification/results/engine-module-under-2-0-entry.md)).

### preferLogDetails

- **Asks for:** `details` in every `log.debug`, `audit`, `error` and `emergency` call.
- **Why:** the title is a short label. NetSuite cuts it to 99 characters without an error ([log-title-length](../verification/results/log-title-length.md)), so a message or value put there can lose its end. Oracle says details hold up to 3999 characters, and an object passed as details is stored as JSON ([log.debug](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4430385329.html); that limit is unverified). The rule comes from the `log-args` rule of the two ESLint plugins, which asks for both by default.
- **Leave it off when:** you log short markers, such as `log.debug("start")`, that say all they need to in the title. Oracle marks `details` optional.

### preferMatchingModuleNames

- **Asks for:** one name per `N/` module, the last part of its path: `record` for `N/record`, `serverWidget` for `N/ui/serverWidget`. A leading underscore is accepted.
- **Why:** a `define` callback receives its modules by position, so nothing but the name shows which module a parameter holds. With one name everywhere, `record.load` means the same thing in every file, a search for it finds every use, and code copied between files keeps working. The rule comes from the `module-vars` rule of the two ESLint plugins.
- **Leave it off when:** your project already uses other names, such as `ui` for `N/ui/serverWidget`. The names are fixed, because Biome plugins take no options.
