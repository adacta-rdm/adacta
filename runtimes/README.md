# Runtimes

The app depends on contracts, such as `ApplicationDatabase`, `StorageEngine`,
and `EmailSender`. A runtime gives their implementations and the commands that
develop, build, and serve the app. This repository has one runtime, `bun/`.

## The contract

- `Runtime.ts` defines the contract and checks the selected runtime with types
  only. A missing export or a different signature fails the type check.
- `__tests__/` holds the tests that each runtime must pass without changes. For
  example, a write that breaks a unique constraint rejects with
  `UniqueConstraintViolationError`, whatever the database driver reports. Tests
  of one engine only stay next to that engine.
- `EmailSender` accepts `{ to, subject, text, html }` and resolves when the
  transport accepts the message. The runtime owns the sender address and the
  delivery settings. Templates and account logic do not import a transport.
  Tests use a sender that captures the email.
- `usersAdmin(args)` creates administrators and changes roles from a server
  terminal. No public endpoint does this.
- A command in `scripts/` checks its arguments before it calls the runtime. For
  example, `seed:load a b` stops with an error in each runtime.

## Selecting a runtime

The alias `~runtime` in `tsconfig.json` selects the runtime:

```json
"~runtime/*": ["./runtimes/bun/*"]
```

- Code outside `runtimes/` imports a runtime only through this alias. Bun,
  TypeScript, Vite, and Vitest all resolve it.
- A new runtime is a new directory next to `bun/`, and the alias points to it.
  No other file changes.
- Vite configuration files are an exception. Vite loads them before it applies
  the alias. A runtime that needs its own Vite configuration names it in its
  `dev` and `build` operations.
- A runtime describes what the code runs on, not where. A different database,
  for example a database server instead of an SQLite file, is a different
  runtime.
