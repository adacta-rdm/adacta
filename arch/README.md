# Architecture tests

This directory contains architecture tests that serve as guardrails to enforce
our coding standards, conventions, and styles. Whenever possible, formulate a
test that can reliably catch deviations.

`CONVENTIONS.md` states the rules.

- `lint/` holds the rules that check one file. See `lint/README.md`.
- `checks/` holds the rules that compare several files. `graph/` reads the
  imports and exports of all source files once and passes them to each check.
- `route-modules.arch.test.ts` checks the shape of route files.

Each check states its level in its own file. `bun run lint` prints the findings
of every check. Only the level `error` fails `bun run lint` and
`checks.arch.test.ts`. The other levels are `warn` and `recommend`. A rule starts
as a warning and becomes an error when the code follows it.

A message states the rule, its reason, and the possible fixes. A person or an
agent acts on the message alone.
