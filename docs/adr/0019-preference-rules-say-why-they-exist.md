# Preference rules are in `all` only, and each says why it exists

Some rules ask for a style that no source requires, and the code works either way. That is a fair thing to offer and a poor thing to impose: a consumer cannot drop one rule from a preset ([ADR 0013](0013-rule-severity-means-it-breaks-or-it-should-not-be-done.md)), and one who isn't told the reason cannot judge whether to keep it.

## Decision

- **Named, levelled and placed alike.** A **preference rule** (see the [glossary](../../GLOSSARY.md)) is named `prefer...`, is `warn`, and is in `all` only. A rule for something Oracle requires is not a preference, so it is never named `prefer...` ([rule names](../rule-priority.md#rule-names)).
- **A written reason.** Each preference rule has a short section under [Preference rules](#preference-rules), and its page links to it. A preference we can't give a reason for is not shipped.
- **No opposite pairs.** We don't ship two rules that ask for opposite styles. Where sources disagree, the source tiers pick the side ([rule-priority.md](../rule-priority.md#source-tiers)).

The last point supersedes [ADR 0006](0006-suitescript-globals-have-two-opposite-loading-styles.md), which had a pair of rules each for `log` and `util`. Both are globals (C-001 in [contradictions.md](../verification/contradictions.md)), so code runs without loading `N/log` or `N/util`. Oracle's upgrade skill still recommends loading `N/log`, because it "makes dependencies clearer", and the SAFE guide says you "MUST import" it. Oracle's documentation says only that you don't need to load either module, not that you shouldn't. We apply the same recommendation to `N/util`. So 2.0 has one answer, load the module: `noMissingModules` reports a file that doesn't, and `requireLogModule`, `requireUtilModule`, `noLogModule` and `noUtilModule` are deleted.

## Considered Options

- **Offer both styles and let the consumer pick** (ADR 0006). Dropped: one rule of each pair advised against what the higher-ranked sources recommend, and a consumer who enabled both got a warning on every module.

## Preference rules

One section per rule, headed with the rule's name: what it asks for, why, and when to leave it off. The sections are written with the 2.0 preset changes ([#315](https://github.com/nemchik/biome-plugin-suitescript/issues/315)).
