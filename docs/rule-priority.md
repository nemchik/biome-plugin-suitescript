# Rule priority

How to decide where a new rule comes from, whether it belongs here at all, and which rule wins when two disagree. Read this before adding or changing a rule.

## Tier 0: repository decisions

Tier 0 holds decisions made in this repository that override every source: Oracle's skills and documentation, the ESLint plugins that inspired rules, type definitions and Biome's own behavior. It is not a source and has no external link. Every Tier 0 entry is an ADR in `docs/adr/`, so its reasons are recorded. The decisions today:

- [ADR 0002](adr/0002-options-are-separate-rules.md): rule options are separate rules (`logRequireTitle`, `logRequireDetails`).
- [ADR 0004](adr/0004-assume-suitescript-2-1-only.md): assume SuiteScript 2.1 only.
- [ADR 0005](adr/0005-guessing-rules-are-in-no-preset.md): rules that guess are in no preset.
- [ADR 0006](adr/0006-suitescript-globals-have-two-opposite-loading-styles.md): `log` and `util` are SuiteScript globals, each with two opposite loading styles.
- [ADR 0013](adr/0013-rule-severity-means-it-breaks-or-it-should-not-be-done.md): a rule's severity says whether the code breaks (`error`) or only should not be done (`warn`), whatever level its source gives it.
- [ADR 0016](adr/0016-minimal-reports-only-verified-unrunnable-files.md): `minimal` reports only files a verification shows NetSuite cannot run, whatever a source says about where a rule belongs.

Process rules for agents (read sources in full, never truncate) are in `AGENTS.md`, not here, and the architecture ADRs 0001 and 0003 have no outside source to override. Add a Tier 0 ADR only when a decision departs from a source or from Biome's behavior and is hard to reverse, surprising without context and a real trade-off.

## Source tiers

Rules come from one of five tiers of sources. When sources disagree, the lower tier number wins, and a Tier 0 decision wins over all of them.

1. **Oracle SuiteCloud SDK agent skills**: `packages/agent-skills` in `oracle/netsuite-suitecloud-sdk`, read from this repo's copy in `.agents/skills/` (see [agent skills](agents/skills.md)). Skills rank in this order, and inside a skill the main `SKILL.md` outranks its `references/` and appendices:
    1. `netsuite-owasp-secure-coding`
    2. `netsuite-sdf-safe-guide`
    3. `netsuite-suitescript-upgrade`
    4. `netsuite-suitescript-learning` (last of the four because it contradicts the upgrade skill on `N/log`)

    Skills we have not drawn rules from (finance analyst, roles and permissions, records reference, UIF/SPA reference, project documentation, AI connector) rank below these four. Use them only if they state something that applies to SuiteScript source. A new rule that draws from a skill not ranked above must add that skill to the ranking in the same change, at the position its authority warrants.
2. **Type definitions**: community TypeScript definitions for the `N/` modules. They carry corrections for places where Oracle's documentation is inaccurate and tend to be more accurate than it, though they are not perfect, and a skill outranks them. A type definition can back a rule without confirmation from Oracle's documentation. The README names the project and says which version it is written for.
3. **Oracle documentation**: the NetSuite help center (SuiteScript 2.1 module, script type and best-practice pages).
4. **SuiteScript-specific rules**: anything about SuiteScript that does not apply to JavaScript in general (community plugins, our own experience of the platform). These rules may be opinionated: a good practice we recommend without a stronger source behind it belongs here, with the opinion and the reason stated in the rule's comment.
5. **Generic JavaScript rules**: JavaScript checks that benefit SuiteScript and that Biome does not already cover. See [Generic JavaScript rules](#generic-javascript-rules).

Verified behavior is not a tier. It decides whether a source's claim about the platform is true, and applies across every tier (see [Verified facts](#verified-facts)).

## Conflicts

The agent skills (tier 1) outrank the type definitions (tier 2), and the type definitions outrank Oracle's documentation (tier 3). Oracle's documentation has known mistakes (for example, the N/https default `Content-Type` table contradicts the `https.post` page, the `createSecretKey` sample uses an option the method page does not list, and the `sendRedirect` page says parameters must be prefixed `custparam` while its own sample does not; all three verified: [https-default-content-type](verification/results/https-default-content-type.md), [crypto-api-secret](verification/results/crypto-api-secret.md), [redirect-parameter-prefix](verification/results/redirect-parameter-prefix.md)), and the type definitions include corrections for such cases. The skills are written for agents, to steer code toward best practices that neither the documentation nor the type definitions cover. The skills also contradict each other and sometimes themselves, which is why they are ranked among themselves and why `SKILL.md` outranks its references.

Do not weaken or drop a rule because a lower-ranked source disagrees. When a source's claim loses to a higher-ranked one (as the learning skill's "`N/log` is not global" does, or a documentation page that a type definition contradicts), say so in the rule's source comment. Where a type definition and Oracle's documentation disagree, follow the type definition and note the disagreement there.

A rule that is `error` because a skill says the code fails, with nothing in the documentation to confirm it, keeps its severity. Its source comment says the claim comes only from the skill and has not been checked against the documentation, so a later check can confirm it or downgrade the rule.

Overriding a higher-ranked source or Biome's behavior is allowed only as a Tier 0 decision: write the ADR, then cite it in the rule's source comment and in the README "Rule source" column, naming the source being overridden.

## Verified facts

A verification is a test run in a NetSuite account, recorded in [`docs/verification/`](verification/README.md). It is evidence, not a source of rules, so it has no tier. It settles whether a source's claim about the platform is true.

- A verification overrides a source's claim about **what the platform does**: what an API accepts or rejects, whether something fails, whether a member exists or what it returns. Where an agent skill, the type definitions or Oracle's documentation says one thing and the verified behavior is another, the verified behavior wins, whatever the source's tier.
- A verification does not override a **recommendation**: a practice to follow or avoid, such as a security habit or "load `N/log` explicitly". A recommendation stands even when the platform works without following it, unless the verification proves the recommendation cannot work or rests on a false premise. Then drop or reshape the rule and record the decision on the results page.
- A verification shows only what the tested account has. A refusal or an absence where the feature it depends on is off does not disprove a source that says a script type exists: a script type an Oracle skill or page cites, or that a verification shows (NetSuite's tag value list, a script record created from it), is allowed by every rule ([ADR 0016](adr/0016-minimal-reports-only-verified-unrunnable-files.md), amendment 2026-12-20). A type NetSuite refuses for 2.1 with no feature involved, deprecated or unsupported, is still reported.
- A claim nobody has verified stays marked "unverified" in the rule's comment and the README. Where sources contradict each other, the contradiction is listed in [`docs/verification/contradictions.md`](verification/contradictions.md) with its status, and the rule cites it.
- A decision that follows from a verification becomes a Tier 0 ADR only when it meets the ADR criteria (hard to reverse, surprising without context, a real trade-off). Otherwise the results page records it.

Document every verification: the test performed, the NetSuite version, the results, the explanation and the decision. [`docs/verification/README.md`](verification/README.md) has the methods and the template.

## Contradictions

No rule ships with a platform claim that rests on an unverified contradiction. This is a standing release gate: a rule whose contradicted claim is still unverified waits, or is left out, until a test settles it.

What a rule's platform claims need beyond that, by where the rule is:

- **`recommended` and `all`:** a claim no source contradicts may ship unverified, marked "unverified" in the rule's source comment.
- **`minimal`:** the failure the rule reports is verified: a page in `docs/verification/results/` shows the code is unrunnable ([ADR 0016](adr/0016-minimal-reports-only-verified-unrunnable-files.md)).

Two kinds of conflict are not settled by a test:

- A **recommendation conflict**, where two sources state opposite advice, can't be tested. It is decided by source tier, recorded as "not testable" in [`contradictions.md`](verification/contradictions.md), and can back only a rule in no preset.
- A **code sample** that breaks another source's advice is evidence about behavior, not advice. It is recorded in `contradictions.md`, but it is not a recommendation conflict, so it does not move the rule that follows the advice. Its section also has the status "not testable" (only three statuses are allowed), but, not being a recommendation conflict, it does not limit which preset a rule is in (C-020, C-038).

## Severity and presets

A consumer cannot change a rule's level or drop one rule from a preset, so every level means the same thing ([ADR 0013](adr/0013-rule-severity-means-it-breaks-or-it-should-not-be-done.md)). There are only two:

- **`error`:** the code fails or breaks. It throws, fails on upload or deploy, or silently does nothing or the wrong thing (a discarded header, ignored log output, an `each` that stops after one result, a check that is never true). The upgrade skill's Critical ("must fix before deployment") and High ("likely bugs if not fixed"). A check counts only when it is never true for anything it can see: `noErrorInstanceof` is `warn`, because `e instanceof Error` is never true for a SuiteScriptError, but a `catch` can also see a plain JavaScript error, for which the check is right.
- **`warn`:** the code works but is a bad idea, not idiomatic, or a style choice. The upgrade skill's Medium ("code will work but is not idiomatic SS2.1") and Low ("style improvements").

No rule is `info`: it could never fail a consumer's CI.

Security rules follow the OWASP skill's levels: Critical ("Exploitable immediately") and High ("Significant risk requiring prompt remediation") are `error`, Medium and Low are `warn`.

A verification settles which level a rule has, and overrides every source's claim about the platform, including a skill's rating of its own item (see [Verified facts](#verified-facts)). A rule whose failure has never been verified keeps the level its source gives, until a probe settles it; what each preset needs as evidence is listed under [Contradictions](#contradictions).

Presets, which a rule's author may override with a recorded reason:

- An `error` rule goes in `minimal` only when it never guesses and reports only code that makes a file [unrunnable](../GLOSSARY.md). The evidence it needs is listed under [Contradictions](#contradictions); which verified failures may be generalised (to other script types, to libraries, to other members or versions) is stated once, in [ADR 0016](adr/0016-minimal-reports-only-verified-unrunnable-files.md). Its data names the results pages in `verifications`. This bullet has no override, and `npm run new-rule` never puts a rule in `minimal`.
- An `error` rule from any tier goes in `recommended`.
- Tier 1, 2 and 3 conventions (`warn`) go in `recommended` when the source states them as a requirement ("must", "do not") and in `all` when it only recommends them.
- A rule that enforces only a style (a naming or logging convention) goes in `all`, whatever its tier, because a consumer of `recommended` cannot drop it.
- Tier 4 conventions go in `all`.
- Tier 5 rules are opt-in (in no preset) unless they would fail at runtime or on upload.
- A rule that guesses (a heuristic whose reported claim may itself be false for the code it flags) is in no preset ([ADR 0005](adr/0005-guessing-rules-are-in-no-preset.md)), not `recommended` and not `all`. This holds whatever its level.

## Splitting a rule

When parts of one rule belong in different presets, for example when one part makes a file unrunnable and another only breaks on some paths, split it: Biome plugins take no options, so the parts become separate rules ([ADR 0002](adr/0002-options-are-separate-rules.md)). The original keeps its name and the broader part, and stops reporting what the new rule reports, so no finding is reported twice; the part that moves becomes a new rule with its own fixtures and page. Findings move rather than disappear, so a split is a minor release ([ADR 0012](adr/0012-1-0-means-a-stable-surface-adoptable-by-a-legacy-project.md)). A split that cannot keep the original name waits for a major release.

The pair decides the split once: one module in `src/lib` returns the findings with an `unrunnable` verdict (`SplitFinding` in `src/lib/split.ts`), the new rule reports those that are `true` and the original those that are `false`. Register the pair with `splitFrom: "<original>"` in the new rule's data file, and add a reporter, `test/split-pairs/<new rule>.ts`, that passes every finding of the shared module to `report`. `test/split-pairs.test.ts` runs both rules and the reporter on every fixture of the pair, and fails when a rule reports a finding of the other side, drops one, or both rules report the same line. A line both rules report is allowed only when it holds two different findings, each with its own fix (a refused `@NScriptType` value and a second `@NScriptType` in the same JSDoc block, say): list it in `KNOWN_OVERLAPS` in that test with its reason. One finding reported by both rules is never allowed.

## Native Biome rules

When Biome already ships a rule for what an Oracle source asks, do not reimplement it. Turn the rule on in the preset configs (`NATIVE_RULES` in `scripts/native-rules.ts`, which `scripts/build-manifest.ts` turns into `configs/minimal.json`, `recommended.json` and `all.json`), even when Biome enables it by default or in its recommended set, and list it in the README rules table as Tier 5 with a link to Biome's documentation. List only the native rules enabled because a Tier 1, 2 or 3 source asks for them; the `recommended` and `all` configs enable Biome's own recommended rules too, but those are not listed, and `configs/minimal` turns them off ([ADR 0016](adr/0016-minimal-reports-only-verified-unrunnable-files.md)). Include nursery rules when they solve an Oracle concern, and note that they may change. Turn off any Biome rule that conflicts with one of ours (as `noUnusedFunctionParameters` is, because `noExtraParams` wants one callback parameter per dependency). A plugin cannot extend or scope a native rule, so a check that needs script-type awareness stays a plugin rule: Biome's `noAlert` is on in the presets, and `noBrowserGlobals` still reports `alert` in server scripts as an `error`.

## Low-confidence rules

A rule whose source is clear but whose detection guesses (its reported claim may be false for the code it flags, because it reads names, sees only literals, or cannot tell what the code does) may still be written: put such a guessing rule in no preset, mark it opt-in in the README rules table, and give the reason there. This does not apply to a rule whose claim is always true but whose consequence depends on intent, such as `noErrorInstanceof`: it does not guess. Do not write a rule when its sources contradict themselves or when it needs information a static AST cannot provide.

## Generic JavaScript rules

Do not add a generic JavaScript rule just because it is good practice. Add one only when all of these hold:

- It has a SuiteScript-specific justification: a platform behavior (such as the GraalJS runtime) or a statement in a tier 1, 2 or 3 source.
- Biome's built-in rules do not already cover it. Check Biome's rule list first, and prefer enabling the Biome rule in a consumer's config over reimplementing it.
- The rule's source comment names that justification.

If Biome later ships an equivalent, remove or deprecate our rule.

## SuiteScript version

Always assume SuiteScript 2.1 explicitly. Do not consider SuiteScript 1.0, 2.0 or 2.x in current or future rules, configs, tests or documentation, because Oracle is deprecating them. Never document how to override or disable a rule to keep backwards compatibility with those versions. The exceptions ([ADR 0004](adr/0004-assume-suitescript-2-1-only.md)) are a rule whose purpose is to flag 1.0 leftovers (`noSuiteScript1Api`, `noUntaggedSuiteScript1`), a `@NApiVersion` that is not 2.1 (`noOldApiVersion`, `requireApiVersion21`), or what a 2.0 or 2.x tag breaks in a file (`noModernSyntaxInSuiteScript20`, `noSuiteScript20SyntaxError`, `noSuiteScript21OnlyModule`, `noSuiteScript21OnlyDependency`, `noRestletStringReturn`). Such a rule reports only those: 1.0 code, a missing or older `@NApiVersion` tag (`requireApiVersion21` and `noUntaggedSuiteScript1` report a file with no tag), or what a 2.0 or 2.x tag breaks; it never reports 2.1 code for being 2.1, and its message tells the user to move to 2.1. Two `minimal` rules read the tag only to stay within what was verified, not to support 2.0 or 2.x ([ADR 0004](adr/0004-assume-suitescript-2-1-only.md), [ADR 0016](adr/0016-minimal-reports-only-verified-unrunnable-files.md)): `noApiCallInDefine` reports a `record.Type` read in a 2.1 script or a library, not in a 2.0 or 2.x script, where it was seen to run, and `noUnsupportedScriptType` checks only 2.1 files, the only version its values were tested in.

## Reading Oracle sources

When reading Oracle documentation or agent skills, never truncate: read each page or file in full, page through anything long, and read every material it references. A summary, an excerpt or a search snippet is not a reading. Quote the source verbatim in the rule's comment and say which file or page it came from.

## Recording the source

Every rule's source comment names its tier and source, and the README "Rule source" column links to it, prefixed with its tier. A rule shaped by a Tier 0 decision also names the ADR in its comment, and the README cell starts with `Tier 0: [ADR NNNN](...)`. Tier 0 does not change where the rule sorts in the table, which uses its lowest source tier.

The README table is generated: give the rule's description, sources and preset (or opt-in reason) in its data file, `scripts/rules/<name>.ts`, run `npm run build` and then `npm run readme`, and commit the result. `test/readme.test.ts` fails when the table is stale.
