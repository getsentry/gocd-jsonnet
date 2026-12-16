# Testing

See [AGENTS.md](../AGENTS.md) for the commands that run the tests.

## Tooling

`mise.toml` pins Node.js, go-jsonnet, Oxlint, and Oxfmt, and `mise.lock` records their checksums.
CI installs the same versions. The tests and lint checks have no npm dependencies.

`mise run test` runs `node --test test/*.mjs`. Helpers in `test/utils/` and fixture data
are not test files.

Import `test` from `test/utils/test.mjs`, not `node:test`. It passes each test an
`assert` with `ok`, `equal`, `deepEqual`, and `throws` from `node:assert/strict`,
and fails a test that runs no assertion. Oxlint rejects direct imports of
`node:test` and `node:assert`. Pass `assert` to helpers such as `assert_testdata`.

`mise run lint` runs Oxlint for JavaScript, Oxfmt for supported source,
configuration, and documentation files, and `jsonnetfmt --test` and `jsonnet-lint`
for Jsonnet. `mise run fmt` fixes lint issues and formatting. Oxfmt leaves Jsonnet
formatting to `jsonnetfmt`, and golden files are explicitly excluded from formatting.

## Fixtures and goldens

Each jsonnet file in `test/testdata/fixtures/<library>/` is a test case.
The test renders the fixture and compares the output with its golden file in `test/testdata/goldens/<library>/`.
`get_fixtures()` in `test/utils/testdata.mjs` collects the fixtures.

When a golden file does not exist, the test writes it from the current output.
To update a golden, delete it and run the tests again.
Review the new golden before you commit it.

A fixture named `*.failing.jsonnet` is expected to fail to render.
`get_fixtures()` skips these fixtures.
Write a test that expects the error, like the ones in `test/pipedream.mjs`.

## Test a change on GoCD

1. Create a pipedream pipeline in a dev GoCD config repo.
1. Set the gocd-jsonnet `version` in that repo's `jsonnetfile.json` to your branch name.
1. Refresh the config repo in the GoCD UI, or wait for GoCD to poll it.

GoCD picks up each push to your branch on the next refresh.

## Preview a change in a service

1. Set the gocd-jsonnet `version` in the service's `jsonnetfile.json` to your branch name.
1. Run `make gocd` in the service repo to render its pipelines locally.
1. Review the generated pipeline files.
