# Lint rules

`adacta.ts` is an oxlint plugin with the rules of this codebase.
`oxlint.config.ts` loads it through `jsPlugins` and turns on each rule.
`bun run lint` then reports a break of a rule at its line.

A rule here checks the shape of one file. A rule that compares several files
cannot see them from one file. It is written as a test instead. The `overrides`
in `oxlint.config.ts` state which paths a rule skips.

A rule has the format of an ESLint rule. Its `create` function returns
handlers for kinds of syntax nodes, such as `VariableDeclarator`. A handler
reports a node with `context.report`. oxlint marks plugins as alpha. Therefore
an update of oxlint can change this interface.

Each rule is tested in `rules/__tests__/`, in a file named after the rule.
`testUtils/lint.ts` writes code samples to a temporary directory and lints them
with one rule and its overrides. The oxlint `RuleTester` refuses to run under
Bun. Therefore the tests run oxlint itself.

## One value export per file

`adacta/one-export` allows at most one value export. Each exported function,
class, enum, variable binding, default export, and name in `export { a, b }`
counts. Re-exports count too. `export * as name from "./module"` counts as one.
`export * from "./module"` is reported because its number of exports is unknown.
Type aliases, interfaces, and exports marked with `type` do not count.

A real exception uses an oxlint disable comment with a reason. For example:

```ts
/* oxlint-disable adacta/one-export -- This module implements a framework contract that requires both names. */
```

Keep the reason specific to the file.

This rule applies outside `lib/` and `app/lib/`.

## Other rules

`CONVENTIONS.md` states the purpose of each rule. Each is a warning until the
code follows it.

- `adacta/export-names-file` requires a file with one value export to be named
  after it.
- `adacta/topic-file-name` requires a file in a library with several value
  exports to have a kebab-case name.
- `adacta/no-single-export` reports a file directly in `lib/` or `app/lib/` with
  one value export. A file inside a directory may have one.
- `adacta/no-re-export` reports a file that passes on values from another file.
- `import/no-default-export` reports a default export outside the files that a
  framework or tool loads.
- `max-lines` reports a file with more than 300 lines of code.

`arch/checks/` holds the rules that compare several files.
