# Maintaining

Scheduled workflows keep generated data and vendored files current. Each opens a pull request when something changed; none merges itself. Review the diff before merging.

| Workflow          | Runs                                                               | Opens a PR when                                                                                      | What to check                                                                                                                                                                                                 |
| ----------------- | ------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `sync-docs.yml`   | Mondays (`release.yml` also runs `npm run docs` before publishing) | A rule page, their index, the ESLint migration table or the evidence index is stale (`npm run docs`) | The pages match the rules' data, and the evidence index the results pages.                                                                                                                                    |
| `sync-skills.yml` | Mondays                                                            | A skill source changed (`npm run skills:update`)                                                     | Read the skill diff itself for injected instructions or new scripts. Changes under `netsuite-*` skills need a check of the rules that cite them against `docs/rule-priority.md`. See `docs/agents/skills.md`. |

`ci.yml` also runs on Mondays, with only its `test (latest)` job, to find a Biome release that breaks the plugin while nobody is pushing. It opens no pull request: GitHub notifies the person who last changed the workflow's `cron` line or re-enabled the workflow ([Notifications for workflow runs](https://docs.github.com/en/actions/concepts/workflows-and-actions/notifications-for-workflow-runs)), if their notification settings include Actions. GitHub disables scheduled workflows after 60 days without repository activity. A disabled `ci.yml` may not start for pull requests either, so if `test (locked)` and `test (latest)` never start after a quiet period, enable the workflow on the Actions tab.

Renovate keeps dependencies and action pins current and auto-merges safe updates (see `.github/renovate.json`): dev dependencies are pinned, the `@biomejs/biome` peer range stays a caret, and Biome and `@biomejs/runtime` update together. On a `@hitc/netsuite-types` update, `renovate-typings.yml` runs `npm run sync-modules` and `npm run sync-typings` on Renovate's branch, pushes the result as `github-actions[bot]` and dispatches `ci.yml`, `code-quality.yml` and `breaking-notes.yml`, because GitHub may hold `pull_request` runs from a `GITHUB_TOKEN` push for approval; those held runs can be ignored. If the required checks still show "Expected" on such a pull request, close and reopen it to start them. New modules, options and enum values appear in `src/lib/modules.ts`, `src/lib/typings-data.ts` and `src/lib/enum-data.ts`; if the typings gap test fails, a gap in `scripts/typings-gaps.ts` was fixed upstream and can be removed. Releases come from release-please: merging its release PR publishes to npm through trusted publishing (`release.yml`, no token).

GitHub holds the release PR's runs the same way: approve them on the pull request to start the required checks before merging, and close and reopen it only if that does not start them.

Before the publish, the `publish` job packs the package once, installs that archive with npm and with pnpm in empty folders, and lints with it: every config and preset, one rule by name, the rules in no preset and one ignore comment (`scripts/try-package.ts`). It then publishes the same archive. A failure names what broke, and nothing is published: if the install failed on a network error, choose "Re-run failed jobs"; if the package is at fault, release a fix as a new version. The `test (locked)` check runs the same script on every pull request. To run it yourself: `npm pack`, then `node scripts/try-package.ts biome-plugin-suitescript-<version>.tgz`.

After the publish, the `try-release` job waits up to 20 minutes until npm serves the new version as `latest`, then installs it from npm in an empty folder and lints with it in the same way (`scripts/try-release.ts`). When it fails after `publish` passed, the version is on npm or on its way, and npm never takes the same version twice, so do not publish again:

- **npm does not serve the version as `latest`:** wait, then choose "Re-run failed jobs", which repeats only the check. If it still fails, look at the package's page on npmjs.com and at [npm's status](https://status.npmjs.org). A run of an older release always fails here, because `latest` has moved on.
- **The install or a check after it fails:** if the install failed, choose "Re-run failed jobs" once first, because npm can list a version before its files are ready. If it fails again, or a check after the install failed, consumers have the same problem. Run `node scripts/try-release.ts` in a checkout of the release to see it, then release a fix as a new version. If the release is unusable, point `latest` back until then: `npm dist-tag add biome-plugin-suitescript@<last good version> latest`.

"Re-run all jobs" on a release does not publish again either: it skips `publish` and repeats the check. If `publish` itself failed, use "Re-run failed jobs", unless npm took the version anyway: then `publish` keeps failing, and "Re-run all jobs" runs the check instead. When the GitHub release exists but `publish` was skipped (after "Re-run all jobs", or because the `release-please` job failed after it made the release), no re-run publishes that version and `try-release` fails: release a new version.

The code-owner rule in `.github/CODEOWNERS` makes review of `.agents/` and `skills-lock.json` mandatory.

## Merge settings

These are repository settings, so no file shows them ([#49](https://github.com/nemchik/biome-plugin-suitescript/issues/49)):

- **Pull requests:** squash merging only. The squash commit takes the pull request title and the commit messages ("Pull request title and commit details"), so the title that `PR title` checked is the one release-please reads.
- **Ruleset "main CI":** `main` cannot be deleted or force-pushed, and a merge needs `test (locked)`, `test (latest)`, `quality`, `typecheck`, `differences`, `PR title` and `Breaking notes`. It names each check by its job name, so rename a job in both places.
- **Ruleset "code owner review":** changes go through a pull request, with code owner review for the paths in `.github/CODEOWNERS`.

Admins can bypass both rulesets. `renovate-typings.yml` cannot dispatch `PR title`, which reads the pull request event: after its push, approve the held run or close and reopen the pull request.

## Breaking notes

The `Breaking notes` check fails a pull request whose squash merge would drop a breaking note from the changelog, and names each lost note. Its log prints the squash commit and the changelog the merge would produce. `npm run breaking-notes -- <pull request number>` runs the same check locally.

release-please keeps one breaking note for each commit it finds in the squash message, and a branch with several commits usually reads as one commit. When the check fails, either split the pull request so each part has one breaking note, or add an override block to the pull request's text. release-please then reads the block instead of the squash message, so list everything the changelog should have:

```text
BEGIN_COMMIT_OVERRIDE
feat(rules): delete noFoo

BREAKING CHANGE: `noFoo` is deleted. Remove it from your config's plugins.

feat(rules): rename noBar to noBaz

BREAKING CHANGE: `noBar` is now `noBaz`.

fix(rules): report a shape noQux missed
END_COMMIT_OVERRIDE
```

- Start each entry with `type: ` or `type(scope): ` after a blank line. An entry that starts with `type!: ` is not separated from the one before it, so mark a breaking entry with a `BREAKING CHANGE:` footer instead.
- Keep each note to one paragraph: release-please drops what follows a blank line, and the check notices only when that is a `-` list.
- Check that the block has every note it should: the check passes when it has fewer than the branch, and its log prints both counts and lists the branch's notes.
- Write each marker once and nowhere else in the text, not even in a sentence: release-please reads from the first one.

The check also fails when the title and a `type!:` commit describe the same breaking change in different words. Make the title match the commit's subject, or put a `BREAKING CHANGE:` footer in the commit.

A breaking commit that a later commit on the branch reverts still counts: take both off the branch.

Editing the text runs the check again. The text also counts after the merge, until the release: a block edited then changes the next release pull request.
