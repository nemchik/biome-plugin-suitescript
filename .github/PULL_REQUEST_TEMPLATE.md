## What and why

<!-- Link the issue this closes (`Closes #123`). -->

## Evidence and deviations

<!-- For every acceptance criterion of every issue this closes: the criterion, then its evidence (a test name, a run's command and output line, or a diff line as `file:line`), or "deviation:" and why. See CONTRIBUTING.md, "Evidence". -->

## Checklist

- [ ] `npm run format` is clean and `npm test` passes
- [ ] Every acceptance criterion of every issue this closes is mapped to evidence or listed as a deviation
- [ ] A new or changed rule has a source comment that quotes and names its source (or states the opinion and the reason), gives the reason for its severity, cites the results page for each platform claim or marks it "unverified", and cites the contradiction id when sources disagree. Its data (in `scripts/rules/`, or at the end of the rule's own file), which holds the tier, is updated, then `npm run build` and `npm run docs` run and the result committed
- [ ] Generated files (`biome-manifest.json`, the preset configs `configs/minimal.json`, `configs/recommended.json` and `configs/strict.json`, `src/lib/modules.ts`, `src/lib/typings-data.ts`, `src/lib/enum-data.ts`, `docs/rules/`, `docs/verification/results/README.md`, the table in `docs/migrating-from-eslint.md`) are regenerated, not edited by hand
- [ ] A verification has its page in docs/verification/results/ and its contradictions.md entry updated, per docs/verification/README.md ("Documenting a verification")
- [ ] Commit messages follow Conventional Commits
