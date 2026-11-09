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
