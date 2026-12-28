# Worktrees

A git worktree is a second checkout of this repository on its own branch, sharing one `.git`. Use one to work on several branches at once: agents building separate tickets in parallel, or a review running while a build goes on. A single change made start to finish doesn't need one; a branch in the main checkout is simpler.

Everything here is plain git, npm and Node. No skill or script is needed.

## What a worktree does not have

A new worktree has only tracked files. These are gitignored, so it starts without them:

- `node_modules/`. The `post-checkout` hook installs only when `package.json` or `package-lock.json` differs between the old and new commit, which a new worktree's first checkout need not show, so run `npm ci` yourself.
- `dist/`, the built rules that the tests and `npm run docs` run. Run `npm run build` (`npm test` builds first).
- `.claude/skills/`, the Claude Code links to `.agents/skills/`. Run `npm run skills:install` ([skills.md](skills.md)).
- `verification/.env.local` and `verification/sdf/`. Run `npm run verify -- doctor`, `deploy` and `run` from the main checkout, never from a worktree ([lesson 4 in automation.md](../verification/automation.md#lessons-specific-to-this-repository)).

## Create

Put worktrees in a folder beside the repository, not inside it, so Biome, `tsc` and the tests never see a second copy of the sources.

```sh
git fetch origin
git worktree add -b <branch> ../biome-plugin-suitescript-wt/<branch> origin/main
cd ../biome-plugin-suitescript-wt/<branch>
npm ci
npm run skills:install
```

Base it on another branch (an integration branch, say) by naming that branch instead of `origin/main`. Use the Node version in `devEngines`, as in the main checkout.

`npm ci` in several worktrees at once can fail on a file rename in the shared SuiteCloud SDK folder (`~/.suitecloud-sdk`), when two installs fetch the SDK jar together. Run `npm ci` again in the worktree that failed; it succeeds once the other install is done.

## Merging parallel branches

Branches that add rules in parallel can still conflict on generated files, shared fixtures and contradiction ids. Resolve each kind the same way:

- **Generated files** (`biome-manifest.json`, the preset configs `configs/minimal.json`, `configs/recommended.json` and `configs/strict.json`, `src/lib/modules.ts`, `src/lib/typings-data.ts`, `src/lib/enum-data.ts`, `docs/rules/`, `docs/verification/results/README.md`, the table in `docs/migrating-from-eslint.md`): take either side, then regenerate with `npm run build` and `npm run docs`, and with `npm run sync-typings` or `npm run sync-modules` when both sides changed the extractor. Then run `npm run format`.
- **Shared fixtures** (such as `test/fixtures/r-server.js`): keep both sides' code, then check each rule's expected counts in its data (`scripts/rules/<name>.ts`, or the end of `src/rules/<name>.ts`). A new rule's preset, sources and cases live in its own files, so those do not conflict.
- **Contradiction ids**: when two branches add the same next id in `docs/verification/contradictions.md`, renumber the later branch's id and every place that cites it.

## Remove

When the branch is pushed or merged, remove its worktree from the main checkout:

```sh
git worktree remove ../biome-plugin-suitescript-wt/<branch>
git branch -d <branch>
```

`git worktree remove` refuses while the worktree has uncommitted or untracked files: commit or discard them first. `--force` discards them; a locked worktree needs it twice (`-f -f`). `git branch -d` refuses a branch that isn't merged into its upstream or `HEAD`; a branch merged by squash always looks unmerged, so check its pull request is merged, then use `-D`.

### The folder stays behind on Windows

On Windows, `git worktree remove` can report success and leave the folder, holding only `.claude/skills/`. `npm run skills:install` makes its links as junctions there, and `git worktree remove` leaves junctions in place without a message (it deletes symlinks). Git has already forgotten the worktree, so running it again does not help.

Delete what is left from the main checkout, with the same command in Git Bash, cmd and PowerShell 7:

```sh
node -e "const fs=require('fs'),w=process.argv[1];for(const d of [w+'/.claude/skills',w+'/.claude',w].filter(fs.existsSync))for(const f of fs.readdirSync(d))fs.rmdirSync(d+'/'+f);fs.rmdirSync(w)" ../biome-plugin-suitescript-wt/<branch>
```

It removes each link without following it, then the emptied folders. `rmdirSync` cannot delete a file, so the command stops at the first real file, or folder with something in it, with an error that names it (`ENOENT` for a file, `ENOTEMPTY` for a folder). Move it out and run the command again.

## End of session cleanup

From the main checkout:

```sh
git fetch --prune origin    # drop remote-tracking branches deleted on GitHub
git worktree list           # every worktree and its branch
git worktree prune          # forget worktrees whose folder is gone
git branch -vv              # "[origin/<branch>: gone]" marks a merged and deleted branch
```

Remove each finished worktree as above, then delete its branch. `git worktree prune` only forgets worktrees already deleted from disk; it never removes a folder.

## An agent's isolation worktree is refused

**What happened.** On Windows, Claude Code refused to start subagents in isolation worktrees with:

```text
Refusing to use <path> as an isolation worktree: git resolves its working tree to <path> (a core.worktree redirect, or a checkout discovered above it), so commands run there would write outside the worktree.
```

There was no `core.worktree` setting. The session path began with `c:\` and git reported `C:/`, and a difference only in the drive letter's case was read as a redirect. It has not happened every time.

A second refusal came when several isolation worktrees were created at once: the message said git could not be run to resolve the working tree. The fix is the same.

**What it cost.** Every subagent in the batch failed to start, and each left a locked stub worktree under `.claude/worktrees/` to remove by hand.

**The fix.**

1. Confirm there is no real redirect: `git config --get core.worktree` prints nothing, and `git rev-parse --show-toplevel` run in the worktree names the worktree.
2. Remove the stubs from the main checkout: `git worktree remove -f -f .claude/worktrees/<name>` for each, then `git worktree prune` and `git branch -D` for the branches they created.
3. Create the worktrees yourself with `git worktree add` (as in [Create](#create)), and give each agent its absolute path to work in, without the isolation option.

The same lesson is recorded in [automation.md](../verification/automation.md#lessons-specific-to-this-repository) (lesson 6).
