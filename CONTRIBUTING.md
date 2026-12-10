# Contributing

This file states the rules for changes to the code and the documentation. See
[README.md](README.md) for how to run Adacta.

## Before you change a file

Read the nearest README in the directory of the file or in a parent directory.
Update that README if your change makes it incorrect.

Read the document that matches the change:

- Decisions that are difficult to change: [docs/adr/](docs/adr/).
- New, moved, or renamed code files: [architecture tests](arch/README.md).

The architecture tests and oxlint must pass. The checks that are switched off
are listed in [arch/README.md](arch/README.md#switched-off-checks).

## Tools

Use Bun. Do not use npm. Run `bun run precommit` before you commit.

## Documentation

- A README describes its directory. Try to keep it below 40 lines. If it gets
  longer, move parts to READMEs in the subdirectories.
- Write what the code cannot show: rules, reasons, and contracts between parts.
  Do not list files, tests, or features.
- Do not write history or plans. Git keeps the history.
- Each topic has one document. Other documents link to it.
- The user manual in `app/docs/` is for people who use Adacta. Write short
  reference pages, like `catalog.md`. Do not quote UI text, list edge cases, or
  give implementation details.

## Code

- Separate the steps of a function with blank lines.
- Start a file with a JSDoc comment if it gives useful context, for example for
  an algorithm or an API contract. Describe what the module does, not how.

## Tests

- Use the smallest type of test that can show the behavior. For example, a sort
  order needs a unit test, not a browser test.
- Write each test in three blocks, separated by blank lines: setup, one call,
  and assertions.
- Write one `test` for each case. Use `test.each` only for input variants that
  need no description. Repeated test code is acceptable.
- Name the outer `describe` after the unit under test. If the unit has several
  methods under test, use one nested `describe` for each method. Name each test
  after its behavior.

The types of tests:

- Unit tests call a pure function in `lib/` or `app/lib/` directly. They need no
  database and no services.
- Component tests render a component with `renderToStaticMarkup` and check the
  HTML. The test gives the component its props.
- Service and request tests get their services from a setup routine. See
  [app/testUtils/](app/testUtils/README.md) and
  [request tests](app/routes/__tests__/README.md).
- Architecture tests check how the code is organized. See
  [arch/README.md](arch/README.md).
- Browser tests run important user tasks in a real browser. See
  [e2e/README.md](e2e/README.md).
