# Rule priority

How to decide where a new rule comes from, whether it belongs here at all, and which rule wins when two disagree. Read this before adding or changing a rule.

## Tier 0: repository decisions

Tier 0 holds decisions made in this repository that override every source: Oracle's skills and documentation, the ESLint plugins that inspired rules, type definitions and Biome's own behavior. It is not a source and has no external link. Every Tier 0 entry is an ADR in `docs/adr/`, so its reasons are recorded. The decisions today:

- [ADR 0002](adr/0002-options-are-separate-rules.md): rule options are separate rules (`requireLogTitle`, `preferLogDetails`).
- [ADR 0004](adr/0004-assume-suitescript-2-1-only.md): assume SuiteScript 2.1 only.
- [ADR 0005](adr/0005-guessing-rules-are-in-no-preset.md): rules that guess are in no preset.
- [ADR 0013](adr/0013-rule-severity-means-it-breaks-or-it-should-not-be-done.md): a rule's severity says whether the code breaks (`error`) or only should not be done (`warn`), whatever level its source gives it.
- [ADR 0016](adr/0016-minimal-reports-only-verified-unrunnable-files.md): `minimal` reports only files a verification shows NetSuite cannot run, whatever a source says about where a rule belongs.
- [ADR 0018](adr/0018-native-biome-rules-come-first.md): a native Biome rule comes before one of ours, and the configs follow Biome's recommendations and leave nursery rules out.
- [ADR 0019](adr/0019-preference-rules-say-why-they-exist.md): a preference rule is in `strict` only and says why it exists, and no two rules ask for opposite styles.

Process rules for agents (read sources in full, never truncate) are in `AGENTS.md`, not here, and the architecture ADRs 0001 and 0003 have no outside source to override. Add a Tier 0 ADR only when a decision departs from a source or from Biome's behavior and is hard to reverse, surprising without context and a real trade-off.

## Source tiers

Rules come from one of five tiers of sources. When sources disagree, the lower tier number wins, and a Tier 0 decision wins over all of them.

1. **Oracle SuiteCloud SDK agent skills**: `packages/agent-skills` in `oracle/netsuite-suitecloud-sdk`, read from this repo's copy in `.agents/skills/` (see [agent skills](agents/skills.md)). Skills rank in this order, and inside a skill the main `SKILL.md` outranks its `references/` and appendices:
    1. `netsuite-owasp-secure-coding`
    2. `netsuite-sdf-safe-guide`
    3. `netsuite-suitescript-upgrade`
    4. `netsuite-suitescript-learning` (below the upgrade skill because it contradicts it on `N/log`)
    5. `netsuite-ai-connector-instructions` (last because it is written for queries an agent runs through the connector, not for scripts)

    Skills we have not drawn rules from (finance analyst, roles and permissions, records reference, UIF/SPA reference, project documentation) rank below these five. Use them only if they state something that applies to SuiteScript source. A new rule that draws from a skill not ranked above must add that skill to the ranking in the same change, at the position its authority warrants.
2. **Type definitions**: community TypeScript definitions for the `N/` modules. They carry corrections for places where Oracle's documentation is inaccurate and tend to be more accurate than it, though they are not perfect, and a skill outranks them. A type definition can back a rule without confirmation from Oracle's documentation. [How the rules work](how-rules-work.md#type-definitions) names the project and says which version it is written for.
3. **Oracle documentation**: the NetSuite help center (SuiteScript 2.1 module, script type and best-practice pages).
4. **SuiteScript-specific rules**: anything about SuiteScript that does not apply to JavaScript in general (community plugins, our own experience of the platform). These rules may be opinionated: a good practice we recommend without a stronger source behind it belongs here, with the opinion and the reason stated in the rule's comment.
5. **Generic JavaScript rules**: JavaScript checks that benefit SuiteScript and that Biome does not already cover. See [Generic JavaScript rules](#generic-javascript-rules).

Verified behavior is not a tier. It decides whether a source's claim about the platform is true, and applies across every tier (see [Verified facts](#verified-facts)).

## Conflicts

The agent skills (tier 1) outrank the type definitions (tier 2), and the type definitions outrank Oracle's documentation (tier 3). Oracle's documentation has known mistakes (for example, the N/https default `Content-Type` table contradicts the `https.post` page, the `createSecretKey` sample uses an option the method page does not list, and the `sendRedirect` page says parameters must be prefixed `custparam` while its own sample does not; all three verified: [https-default-content-type](verification/results/https-default-content-type.md), [crypto-api-secret](verification/results/crypto-api-secret.md), [redirect-parameter-prefix](verification/results/redirect-parameter-prefix.md)), and the type definitions include corrections for such cases. The skills are written for agents, to steer code toward best practices that neither the documentation nor the type definitions cover. The skills also contradict each other and sometimes themselves, which is why they are ranked among themselves and why `SKILL.md` outranks its references.

Do not weaken or drop a rule because a lower-ranked source disagrees. When a source's claim loses to a higher-ranked one (as the learning skill's "`N/log` is not global" does, or a documentation page that a type definition contradicts), say so in the rule's source comment. Where a type definition and Oracle's documentation disagree, follow the type definition and note the disagreement there.

A rule that is `error` because a skill says the code fails, with nothing in the documentation to confirm it, keeps its severity. Its source comment says the claim comes only from the skill and has not been checked against the documentation, so a later check can confirm it or downgrade the rule.

Overriding a higher-ranked source or Biome's behavior is allowed only as a Tier 0 decision: write the ADR, then cite it in the rule's source comment, naming the source being overridden, and in `tierZero` in its data file, which puts it on the rule's page.

## Verified facts

A verification is a test run in a NetSuite account, recorded in [`docs/verification/`](verification/README.md). It is evidence, not a source of rules, so it has no tier. It settles whether a source's claim about the platform is true.

- A verification overrides a source's claim about **what the platform does**: what an API accepts or rejects, whether something fails, whether a member exists or what it returns. Where an agent skill, the type definitions or Oracle's documentation says one thing and the verified behavior is another, the verified behavior wins, whatever the source's tier.
- A verification does not override a **recommendation**: a practice to follow or avoid, such as a security habit or "load `N/log` explicitly". A recommendation stands even when the platform works without following it, unless the verification proves the recommendation cannot work or rests on a false premise. Then drop or reshape the rule and record the decision on the results page.
- A verification shows only what the tested account has. A refusal or an absence where the feature it depends on is off does not disprove a source that says a script type exists: a script type an Oracle skill or page cites, or that a verification shows (NetSuite's tag value list, a script record created from it), is allowed by every rule ([ADR 0016](adr/0016-minimal-reports-only-verified-unrunnable-files.md), amendment 2026-12-20). A type NetSuite refuses for 2.1 with no feature involved, deprecated or unsupported, is still reported.
- A claim nobody has verified stays marked "unverified" in the rule's comment and on its page. Where sources contradict each other, the contradiction is listed in [`docs/verification/contradictions.md`](verification/contradictions.md) with its status, and the rule cites it.
- A decision that follows from a verification becomes a Tier 0 ADR only when it meets the ADR criteria (hard to reverse, surprising without context, a real trade-off). Otherwise the results page records it.

Document every verification: the test performed, the NetSuite version, the results, the explanation and the decision. [`docs/verification/README.md`](verification/README.md) has the methods and the template.

## Contradictions

No rule ships with a platform claim that rests on an unverified contradiction. This is a standing release gate: a rule whose contradicted claim is still unverified waits, or is left out, until a test settles it.

What a rule's platform claims need beyond that, by where the rule is:

- **`recommended` and `strict`:** a claim no source contradicts may ship unverified, marked "unverified" in the rule's source comment.
- **`minimal`:** the failure the rule reports is verified: a page in `docs/verification/results/` shows the code is unrunnable ([ADR 0016](adr/0016-minimal-reports-only-verified-unrunnable-files.md)).

Two kinds of conflict are not settled by a test:

- A **recommendation conflict**, where two sources state opposite advice, can't be tested. It is decided by source tier, recorded as "not testable" in [`contradictions.md`](verification/contradictions.md), and can back only a rule in no preset.
- A **code sample** that breaks another source's advice is evidence about behavior, not advice. It is recorded in `contradictions.md`, but it is not a recommendation conflict, so it does not move the rule that follows the advice. Its section also has the status "not testable" (only three statuses are allowed), but, not being a recommendation conflict, it does not limit which preset a rule is in (C-020, C-038).

## Rule names

The first word says what the rule wants:

- **`no`:** something to avoid.
- **`require`:** something that must be there.
- **`prefer`:** a style that is the consumer's choice, and nothing else: only a [preference rule](../GLOSSARY.md) has this name ([ADR 0019](adr/0019-preference-rules-say-why-they-exist.md)). For something Oracle requires, use `no` or `require`.

No rule shares a name with a native Biome rule, nursery included, in any letter case. A reader could not tell which of the two reported a line.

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
- A `warn` rule goes in `recommended` when at least one of these holds, whatever its tier:
    - Oracle states it as a requirement: "must", "never", "do not", a pitfall, a checklist item or a failed validation check. This does not count when a verification disproved the reason and no other reason remains.
    - The code it reports spends governance units it doesn't need to.
    - It does for `define` what a rule Biome recommends does for `import`, as `noExtraDeps` reports a dependency the callback never receives and Biome's `noUnusedImports` an import nothing uses.
- Any other `warn` rule goes in `strict`: a [preference rule](../GLOSSARY.md), or a check against the type definitions that can be wrong while they lag a NetSuite release.
- A rule that guesses (a heuristic whose reported claim may itself be false for the code it flags) is in no preset ([ADR 0005](adr/0005-guessing-rules-are-in-no-preset.md)), not `recommended` and not `strict`. This holds whatever its level, and before the `warn` bullets above.

## Splitting a rule

When parts of one rule belong in different presets, for example when one part makes a file unrunnable and another only breaks on some paths, split it: Biome plugins take no options, so the parts become separate rules ([ADR 0002](adr/0002-options-are-separate-rules.md)). The original keeps its name and the broader part, and stops reporting what the new rule reports, so no finding is reported twice; the part that moves becomes a new rule with its own fixtures and page. Findings move rather than disappear, so a split is a minor release ([ADR 0012](adr/0012-1-0-means-a-stable-surface-adoptable-by-a-legacy-project.md)). A split that cannot keep the original name waits for a major release.

The pair decides the split once: one module in `src/lib` returns the findings with an `unrunnable` verdict (`SplitFinding` in `src/lib/split.ts`), the new rule reports those that are `true` and the original those that are `false`. Register the pair with `splitFrom: "<original>"` in the new rule's data file, and add a reporter, `test/split-pairs/<new rule>.ts`, that passes every finding of the shared module to `report`. `test/split-pairs.test.ts` runs both rules and the reporter on every fixture of the pair, and fails when a rule reports a finding of the other side, drops one, or both rules report the same line. A line both rules report is allowed only when it holds two different findings, each with its own fix (a refused `@NScriptType` value and a second `@NScriptType` in the same JSDoc block, say): list it in `KNOWN_OVERLAPS` in that test with its reason. One finding reported by both rules is never allowed.

## Native Biome rules

A native rule comes before one of ours, for the reasons in [ADR 0018](adr/0018-native-biome-rules-come-first.md):

- **When a stable Biome rule does what a source asks**, turn it on in the configs instead of writing one, even when Biome already recommends it. When Biome ships a rule that does all that one of ours does, delete ours in the next major release. When it does part, ours stops reporting that part, so no line gets two findings for one problem.
- **When a rule Biome recommends conflicts with one of ours**, change or delete ours. Never turn a recommended rule off in `recommended` or `strict`.
- **When the Biome rule is in nursery**, do not put it in a config. Document it as an opt-in, marked as nursery, and add it to the configs when it graduates.
- **When the check needs to know SuiteScript**, keep a plugin rule, because a plugin cannot extend or scope a native one. `noUnavailableServerGlobals` is an example: it reports a browser global only in a server script.

The severity policy above is for our own rules, whose level a consumer cannot change. They can change a native rule's level and options. So when a source justifies having a native rule on, but how strict it should be is a matter of preference, set it to `on`, which takes Biome's own severity, and leave its options out. `noSecrets` is the example: Oracle says not to hard-code credentials, but the rule also reports some ordinary strings, so its severity (`info` on Biome 2.6.11, although the OWASP skill rates a hard-coded credential Critical) and its threshold are the consumer's choice.

To turn one on, add it to `NATIVE_RULES` in `scripts/native-rules.ts`, which `scripts/build-manifest.ts` turns into the configs, and describe it in `NATIVE_INFO` in `scripts/rule-sources.ts`, which puts it in the [list of rules](rules/README.md#native-biome-rules) with a link to Biome's documentation. List only the rules we chose, because a Tier 1, 2 or 3 source asks for them or because they replace a rule of ours, not everything Biome recommends.

## Low-confidence rules

A rule whose source is clear but whose detection guesses (its reported claim may be false for the code it flags, because it reads names, sees only literals, or cannot tell what the code does) may still be written: put such a guessing rule in no preset, and give the reason as `optIn` in its data file, which marks it opt-in in the list of rules and puts the reason on its page. This does not apply to a rule whose claim is always true but whose consequence depends on intent, such as `noErrorInstanceof`: it does not guess. Do not write a rule when its sources contradict themselves or when it needs information a static AST cannot provide.

## Generic JavaScript rules

Do not add a generic JavaScript rule just because it is good practice. Add one only when all of these hold:

- It has a SuiteScript-specific justification: a platform behavior (such as the GraalJS runtime) or a statement in a tier 1, 2 or 3 source.
- Biome's built-in rules do not already cover it. Check Biome's rule list first, and prefer enabling the Biome rule in a consumer's config over reimplementing it.
- The rule's source comment names that justification.

If Biome later ships an equivalent, [the native rule takes over](#native-biome-rules).

## SuiteScript version

Always assume SuiteScript 2.1 explicitly. Do not consider SuiteScript 1.0, 2.0 or 2.x in current or future rules, configs, tests or documentation, because Oracle is deprecating them. Never document how to override or disable a rule to keep backwards compatibility with those versions. The exceptions ([ADR 0004](adr/0004-assume-suitescript-2-1-only.md)) are a rule whose purpose is to flag 1.0 leftovers (`noSuiteScript1Api`, `noUntaggedSuiteScript1`), a `@NApiVersion` that is missing or not 2.1 (`noOldApiVersion`, `preferLibraryApiVersion`), or what a 2.0 or 2.x tag breaks in a file (`noModernSyntaxInSuiteScript20`, `noSuiteScript20SyntaxError`, `noSuiteScript21OnlyModule`, `noSuiteScript21OnlyDependency`, `noRestletStringReturn`). Such a rule reports only those: 1.0 code, a missing or older `@NApiVersion` tag (`preferLibraryApiVersion` and `noUntaggedSuiteScript1` report a file with no tag), or what a 2.0 or 2.x tag breaks; it never reports 2.1 code for being 2.1, and its message tells the user to move to 2.1. Three `minimal` rules read the tag only to stay within what was verified, not to support 2.0 or 2.x ([ADR 0004](adr/0004-assume-suitescript-2-1-only.md), [ADR 0016](adr/0016-minimal-reports-only-verified-unrunnable-files.md)): `noRefusedModuleScopeCalls` reports a `record.Type` read and a `runtime.getCurrentScript().getParameter()` in a 2.1 script or a library, not in a 2.0 or 2.x script, where NetSuite accepted them, and `noUnsupportedScriptType` and `noUnsupportedModuleInCustomTool` check only 2.1 files, the only version their cases were tested in.

## Reading Oracle sources

When reading Oracle documentation or agent skills, never truncate: read each page or file in full, page through anything long, and read every material it references. A summary, an excerpt or a search snippet is not a reading. Quote the source verbatim in the rule's comment and say which file or page it came from.

## Recording the source

A rule's data file, `scripts/rules/<name>.ts`, or the end of the rule's own file ([CONTRIBUTING.md](../CONTRIBUTING.md#changing-or-adding-a-rule)), holds the tier of each source, and "Rule source" on the rule's page shows the tier and links to the source. The rule's source comment need not repeat the tier (many older ones do, and can stay as they are). It quotes the source verbatim and says which file or page it came from (or, for a Tier 4 opinion with no outside source, states the opinion and the reason), and gives the reason for the severity. It cites the results page for each platform claim or marks the claim "unverified", and cites the contradiction id when sources disagree. The data file also lists the results pages, in `verifications`, which puts them on the rule's page. A rule shaped by a Tier 0 decision also names the ADR in its comment and on its page.

The pages and their index, [docs/rules/README.md](rules/README.md), are generated: give the rule's description, sources and preset (or opt-in reason) in its data file, run `npm run build` and then `npm run docs`, and commit the result. The description is a row in the index, so it has 150 characters at most. What it leaves out goes in `details`, which only the rule's page shows. `test/docs.test.ts` fails when a page is stale or a description is too long.
