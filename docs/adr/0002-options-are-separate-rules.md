# Express rule options as separate rules, presets, and generated files

Biome plugins take no runtime options. Where ESLint had an option (for example `log-args` `requireTitle`/`requireDetails`) we ship separate rules, and for open-ended values (custom module identifiers) a CLI generator, rather than generating every option combination.

The generator clause is superseded by [ADR 0013](0013-rule-severity-means-it-breaks-or-it-should-not-be-done.md): the `generate module-vars` command is removed before 1.0, and no rule is generated per project. Options are still separate rules.
