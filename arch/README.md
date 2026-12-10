# Architecture tests

The tests in this directory check how the code of the repository is organized.
They read every source file once, without running code. Each finding names the
file, the rule, and the fix. Small sample graphs pin each rule, and the
architecture tests enforce the rules on the repository, except the
[switched-off checks](#switched-off-checks).

The rules are one short algorithm:

```
for each source file:
  class = the first entry of the registry that owns its path
  shape: the class states the checks for exports and names; an anchored file
         contains the kind of its class; a helper contains no anchored kind
  place: anchored   -> in the home of its kind
         helper     -> from the current locations of its importers
         test       -> in __tests__/ beside the file it tests
  alive: it is an entry point, or a living file of its own side imports it
```

- The registry in `registry.ts` is the only list of classes. No other code
  decides the class of a file from its path. Each class is one file in
  [kinds/](kinds/README.md), which holds nothing else but kinds and their
  `internal/` helpers. The type of a kind is in `file-kind.ts`.
- A helper is placed in one pass, not by rounds. See
  [placement/](placement/README.md).
- Import code from where it is located, also from an `internal/` directory. A
  placement finding then names where the file belongs. Move it there. Do not
  copy code to avoid a move.
- A file of a layer imports only the layers that its class names.
- A directory holds at most 20 source files.
- Entry points are the files that the framework or a tool loads, so that no file
  imports them: routes, middleware, tables, views, the root files of `app/` and
  `drizzle/config.ts`, `scripts/`, `seed/`, `runtimes/`, `e2e/`, the
  configuration in the root directory, the `cli.ts` of a package in `lib/`, and
  tests.
- Production code and test code are two sides. Test code is the tests and
  `app/testUtils/`. A file that only test code imports is dead, and so is a file
  that only dead code imports. Delete dead code. Do not mark it as used.

No files import each other in a cycle, tests included. This is the oxlint rule
`import/no-cycle`.

Checks that compare files or depend on a file's home belong here.
Path-independent syntax rules belong in oxlint.

## Switched-off checks

A check is an error or it is off. [switched-off.ts](switched-off.ts) lists the
checks and lint rules that are off, because code on `main` does not pass them
yet. `bun run arch:off` shows their findings; `bun run lint` and the tests do
not. The change that removes the last finding of a check also removes the check
from the list.
