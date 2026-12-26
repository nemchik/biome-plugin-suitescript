# Verification

Oracle's agent skills, the type definitions and Oracle's documentation disagree with each other and sometimes with the platform. A verification is a test run in a NetSuite account that shows what the platform actually does. Where a source's claim about platform behavior and the verified behavior differ, the verified behavior wins (see [Verified facts](../rule-priority.md#verified-facts) in `docs/rule-priority.md`; a verification never overrides a recommendation unless it proves the recommendation cannot work).

This folder holds the evidence:

- [`results/`](results/): one page per verification. [Its index](results/README.md) lists them by `N/` module and topic, with the rules and contradictions that cite each.
- [`contradictions.md`](contradictions.md): every known contradiction between sources, whether it is verified, and what was decided.

## When to verify

**Was it tested already?** Look for the module, method or rule in the [evidence index](results/README.md), then open the page it names. Search the pages' text only when the index has no line for it.

Verify, or mark the claim unverified, whenever you:

- add or change a rule that depends on what the platform accepts, rejects or returns;
- research how a module, method or script type behaves;
- find a skill, a type definition or a documentation page that contradicts itself or another source.

An unverified claim stays marked "unverified" in the rule's source comment and on its page until a results page settles it. A contradiction, between sources or within one, goes in `contradictions.md` with its status, and the rule's comment cites its id (`C-001`).

What an unverified contradiction may block, and how a recommendation conflict or a code sample is handled, is stated once in [Contradictions](../rule-priority.md#contradictions): follow it.

**A claim is as wide as its test.** Every verified platform claim, in a rule's text, a doc or a pull request, names the results page that tested the same code shape, under the same conditions, with the same outcome (for a rule's message, its source comment names the page). For example, a test of `define([], factory)` backs that shape only, and a test showing that what a second `define` returns is ignored does not show that the call is ignored.

Narrow a wider claim to what was tested, or mark it `unverified, inferred from <page>` and say what was not tested. A generalisation that [ADR 0016](../adr/0016-minimal-reports-only-verified-unrunnable-files.md) allows counts as verified: write `inferred from <page>` and cite the ADR.

**Claims not yet written up.** To find what still needs a test, search `src/rules` for "unverified", "not confirmed", "not been checked" and "LOW CONFIDENCE", list the unverified contradictions (`grep -B2 'Status:\*\* unverified' contradictions.md`, which prints nothing when there are none), and check the open issues. A claim that needs a runtime check gets its own issue when you find it.

## For agents

If you can run the test yourself, do. The NetSuite connector can not execute a script, but a **probe** can run in a sandbox through the verification runner: write `verification/probes/<slug>.js` and run `npm run verify -- doctor`, then `npm run verify -- run <slug> --draft` ([`automation.md`](automation.md), [ADR 0007](../adr/0007-agents-run-probes-through-a-sandbox-runner.md), [ADR 0009](../adr/0009-the-verification-tooling-is-a-separate-package.md), [ADR 0010](../adr/0010-suitescript-verify-2-writes-the-runner-role-and-hosts-suitelet-probes.md), [ADR 0011](../adr/0011-suitescript-verify-3-runs-probes-under-execution-roles.md), [#74](https://github.com/nemchik/biome-plugin-suitescript/issues/74)). The doctor's failing steps are the user's to do (browser login, role, certificate): relay each and wait. The runner's real deploy and cleanup (`--approved`) are the user's too, in their own terminal.

Before you write a new probe, check the [evidence index](results/README.md), then whether the type definitions repository ([typings-suitescript-2.1](https://github.com/headintheclouddev/typings-suitescript-2.1), its `verification/` folder) has already verified the behavior. Cite its results by commit permalink (`blob/<commit sha>/...`), never by a branch, so the citation keeps pointing at what was read. Where its result and ours disagree, rerun or extend ours until it proves the behavior we rely on, and draft an issue for that repository for the maintainer's approval.

Before you write a probe, read the installed package's guide (`npm run verify -- guide agents`, then `guide probes` and `guide troubleshooting`, the version this repository pins: they hold the lessons for every project) and "Lessons" in [`automation.md`](automation.md) (repo-specific ones): each probe change costs the user a deploy, and one bad probe can take the whole runner down. Batch the probes so the user deploys once, and run `doctor` after each deploy (its self-check proves the deployed runner). Declare each permission a probe needs with `@permission <permkey> VIEW`, and `@writes` for a writing module such as `N/https`; never ask for a permission to be added to a role by hand ([Writing a probe](automation.md#writing-a-probe)). If you meet a runner, deploy, probe or sandbox problem that neither describes (what happened, what it cost, how to avoid it), record a repo-specific one in `automation.md` in the same pull request; for one that applies to any project, open a pull request in the [suitescript-verify](https://github.com/nemchik/suitescript-verify) repository and link it. Correct an entry that turns out to be wrong.

When a probe can not run (the doctor can not pass, or the claim depends on a script type the runner does not cover, anything but a RESTlet or a Suitelet), and only then, prompt the user to run a snippet by hand (the methods below) and paste the output, even when no skill is asking them questions. A write goes to a writing probe (`@writes`, [ADR 0011](../adr/0011-suitescript-verify-3-runs-probes-under-execution-roles.md)), not a snippet. A hand check in the sandbox (an SDF deploy of a disposable project, records created and deleted, a preference toggled and restored) needs the maintainer's authorization in that session, and its results page records the setup and the cleanup ([ADR 0015](../adr/0015-agents-run-hand-checks-only-when-the-maintainer-authorizes-them.md)). Give them the exact snippet and say where to run it. Never run anything in production. Do not guess the result, and do not mark a claim verified from a paraphrase of documentation: verified means a test ran.

**Saving a shared admin page in a hand check.** A setup or admin page shared by the whole account (Company Information, Enable Features, Manage Plug-In Implementations, an account preference) can change more than the field you meant to change when you save it. Before you edit one, dump the state of every field and control on it (value, checked, selected). Before Save, diff the page against that dump: if anything other than the intended field differs, put it back or leave without saving, and tell the maintainer. After Save, reload the page, diff again, and record that diff in the Cleanup section of the results page. Two hand checks met this on one day:

- On Manage Plug-In Implementations, a click meant for one checkbox unchecked an unrelated live Custom GL implementation; a dump taken first caught it before Save ([lesson 35 in automation.md](automation.md#lessons-specific-to-this-repository), [n-plugins-modules](results/n-plugins-modules.md)).
- An unrelated custom field on Company Information was found empty after the page was saved to change the company time zone for [server-locale-timezone](results/server-locale-timezone.md). That save is the likely cause (inferred, not confirmed). A form Save can also leave out a field the form does not show, without an error, so only the diff after a reload shows what was stored.

## Methods

Record the method, the NetSuite version (for example `2026.2`; it is under Help > About), and whether the account is a sandbox or production.

**Do not put the account number in a verification**, nor an account URL, user, token or an internal id of a real record. They identify a company's account, they are not needed to reproduce a result, and they are a security risk in a public repository. Replace ids with placeholders.

### Client scripts: browser console

1. Log in and open any record page.
2. Open the browser developer tools console.
3. Load modules with `require` and print the results:

```js
require(["N/util"], function (u) {
    console.log(
        JSON.stringify({ isArray: u.isArray([]), nanoTime: typeof u.nanoTime }),
    );
});
```

This runs in the browser's JavaScript engine, not the server's, so it says nothing about server-only behavior (`typeof performance` differs between the two).

### Server scripts, quick: script debugger

Customization > Scripting > Script Debugger. Paste a script, run it and print results with `console.log` or the debugger's output. It runs on the server, but behaves differently from a deployed script in places (`util.nanoTime` throws in the debugger). Confirm a surprising result with a deployed script.

### Server scripts, authoritative: deployed Suitelet

Upload a script to the File Cabinet, create a Script record and a Deployment (status Testing, audience yourself) and open the deployment URL. A minimal template:

```js
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define([], () => ({
    onRequest({ response }) {
        const r = {};
        const t = (k, f) => {
            try {
                r[k] = f();
            } catch (e) {
                r[k] = "THROWS: " + e.name + ": " + e.message;
            }
        };
        t("example", () => typeof util.isArray);
        response.write(JSON.stringify(r, null, 1));
    },
}));
```

Other script types (Map/Reduce, Scheduled, User Event, RESTlet) can behave differently from a Suitelet. Test the script type a rule targets.

## Documenting a verification

Copy this template to `results/<slug>.md` (lowercase, hyphens, for example `util-each.md`). Every section is required: a verification without its test, results and decision is not a verification.

```markdown
# <What was settled>

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** YYYY-MM-DD
- **Method:** browser console | script debugger | deployed <script type> | deployed RESTlet (the verification runner)
- **Script type:** RESTlet (only for a probe; also names it: **Probe:** [verification/probes/<slug>.js](../../../verification/probes/<slug>.js))
- **Contradictions settled:** C-0NN (or none)
- **Issue:** #NN (or none)
- **Type definitions repo:** [<slug>](<commit permalink to its results page>) and what it found (only when that repository verified the same thing)

## Test

The script, verbatim, so anyone can run it again.

## Results

The raw output, including error messages. Transcribe any non-keyboard character as [lesson 31](automation.md#lessons-specific-to-this-repository) says, and say so on the page.

## Explanation

What the results mean, and how they relate to what each source claims.

## Decision

What we decided because of the results, and which rules, comments or docs changed.
```

`npm run verify -- run <slug> --draft` writes this page for a probe, with the version, script, output and date filled in and scrubbed of identifiers. Replace each `TODO(verify)`: `npm test` fails while one is left.

Before you write a probe, read the [type definitions repository's](https://github.com/headintheclouddev/typings-suitescript-2.1) `verification/results/`. When it verified the same thing, link its page from ours by commit permalink (press `y` on GitHub; `npm test` fails on a branch link, which drifts). When its results disagree with ours on runtime behaviour, rerun, adjust or extend our probe until the behaviour we rely on is proven, and draft an issue for that repository that explains the contradiction and proposes a new or updated verification; the maintainer approves it before it is posted.

Then update the contradiction's section in `contradictions.md` (status, results page, decision), and cite the results page in the rule's source comment as `docs/verification/results/<slug>.md`. `npm test` fails when a cited results page or contradiction id does not exist. Last, run `npm run build` and `npm run docs` to update the [index](results/README.md), which takes its line from the page's title: make the title say what was settled.
