## What and why

<!-- Link the issue this closes (`Closes #123`). -->

## Evidence and deviations

<!-- For every acceptance criterion of every issue this closes: the criterion, then its evidence (a test name, a run's command and output line, or a diff line as `file:line`), or "deviation:" and why. See CONTRIBUTING.md, "Evidence". -->

## Checklist

- [ ] `npm run format` is clean and `npm test` passes
- [ ] Every acceptance criterion of every issue this closes is mapped to evidence or listed as a deviation
- [ ] A new or changed rule has a source comment naming its tier, and its data file in `scripts/rules/` is updated, then `npm run build` and `npm run readme` run and the result committed
- [ ] Generated files (`biome-manifest.json`, `configs/`, the README rules table) are regenerated, not edited by hand
- [ ] A verification result is reflected in the tracking issue #72 (tick its box), and the matching `docs/verification/results/` page exists
- [ ] Commit messages follow Conventional Commits
