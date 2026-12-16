# AGENTS.md

Jsonnet libraries in `libs/` that generate GoCD pipelines for getsentry services. Consumers install `libs/` with jsonnet-bundler.

## Commands

- `devenv sync`: install mise and the tools pinned in `mise.toml`. Where mise is installed, `mise run setup` does the same.
- `mise run test`: render the fixtures with `jsonnet` and compare them with the goldens, using `node --test`.
- `mise run lint`: Oxlint, Oxfmt, `jsonnetfmt --test`, and `jsonnet-lint`. CI runs it.
- `mise run fmt`: apply Oxlint fixes, Oxfmt formatting, and `jsonnetfmt`.

## Invariants

- Rendered output must match the goldens in `test/testdata/goldens/` byte for byte.
- `libs/bash/` scripts are embedded in rendered pipelines. Editing them changes the rollback goldens.
- Pipeline names (`deploy-<name>`, `deploy-<name>-<group>`, `rollback-<name>`) are the GoCD identity of every consumer's pipelines. Renaming one replaces those pipelines.

## Docs

- Library usage and `render()` configuration: [README.md](README.md)
- Tests, goldens, and testing on GoCD: [docs/testing.md](docs/testing.md)
- Releases and rollout to services: [docs/releasing.md](docs/releasing.md)
