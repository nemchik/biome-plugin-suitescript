# The tag-check CLI checks only explicitly configured script sources

The CLI reads `includes` from `biome-plugin-suitescript.json` (or command-line globs) and refuses to run without one. It does not auto-detect files from SDF `deploy.xml`, because transpiled projects deploy generated output while the authored sources live elsewhere, and plain projects deploy non-script files too. Auto-detection would silently check the wrong files; an explicit list is the only universal answer.

Superseded by [ADR 0014](0014-tag-checks-are-rules-and-the-cli-is-retired.md): the CLI and its config file are removed, and a project scopes the rules to its script sources with Biome's `includes`.
