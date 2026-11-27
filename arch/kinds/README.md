# Kinds

A kind is a class of files with one file in this directory. Every file has
the same shape: its one export is `const kind`, a `FileKind`. The registry
names each kind when it imports it, for example
`import { kind as queries } from "./kinds/queries.ts"`. Entries that share a class
name, such as `app-library.ts` and `packages.ts`, are still one file each. A
kind carries everything that the architecture tests need to know about its
files: which paths it owns, the shape of a file, whether a tool loads it, its
home, where its helpers go, and what it may import. The type
[`FileKind`](../file-kind.ts) describes each value.

Only kinds are in this directory. The registry in `../registry.ts` lists them
once, in the order in which it asks them: the first entry that owns a path
decides its class. A new class is one file here plus one line in the registry.
`../kinds.test.ts` pins the rule. Code that several kinds share, such as
`isTestCode`, `layoutHome`, and `toolDirectory`, is in `internal/`, one export
per file. No kind imports another kind.

The class of a file comes from its path and the kind of a file from its
contents. They can differ. A file in `app/services/` that contains no service
fails its shape check, and a service in `app/lib/` is reported as a helper that
contains a kind.

Some entries need a reason:

- Fixed files, such as `app/root.tsx`, are anchored without a home. Their
  contents can look like another kind, so only their paths classify them.
- `app/testUtils/` is test code. Tests import it, and it imports the code under
  test.
