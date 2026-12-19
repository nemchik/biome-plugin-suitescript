# 1.0 means a stable surface that a legacy SDF project can adopt

Version 1.0 is cut when two things are true together. First, the public surface is stable: rule names, presets and configs. The tag-check CLI and its config file are retired before 1.0, once rules can read the tags, so they are not part of it. Second, an existing SDF project full of legacy code (1.0, 2.0 and 2.x scripts, vendored libraries, untagged modules) can adopt the plugin and trust what it reports: no rule contradicts a verification, and the rules cover the risks a legacy review meets, such as an in-place upgrade from 2.0 to 2.1 or hard-coded ids. A stable surface alone was not enough, because a project that adopts the plugin acts on every finding, and a finding the sandbox has disproved costs more than a missing rule. Before release, the rules run on a real legacy codebase, and every false positive is fixed.

After 1.0, versions follow Biome's practice for its own recommended rules, not ESLint's:

- **Major:** removing or renaming a rule, config or preset.
- **Minor:** adding a rule, adding a rule to a preset, removing a rule from a preset, or changing a rule's severity.
- **Patch:** fewer false positives, and changes to a message.

Consumers who pin an exact version take each change when they upgrade. ESLint changes its recommended set only in a major release; we do not, so new checks reach `recommended` without waiting for a major release.

## Consequences

- 1.0.0 is cut with a `Release-As: 1.0.0` footer on the last pull request in the 1.0 scope. release-please and trusted publishing are otherwise unchanged.
- A consumer's CI can start failing after a minor upgrade. The CHANGELOG names each rule that was added to or removed from a preset, or whose severity changed.

## Amendment (2026-12-18, #257)

Removing a rule from a preset is minor too: a consumer of that preset gets fewer findings, and one who still wants the rule enables it by name. Biome moves its own rules between groups in minor releases. The CHANGELOG names each rule that left a preset. Lowering a rule's severity follows the same reasoning and is minor.
