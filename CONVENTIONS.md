# Conventions

These rules state how the code in this repository is organized. A reader can
then predict where a function is located and what a file contains.

Oxlint and the tests in `arch/` are used to check the rules.

The rules apply to `app/` and `lib/`. Test files are exempt.

## Imports

### No import cycles

For example, `a.ts` imports a function from `b.ts`, and `b.ts` imports a type from
`a.ts`. These two files form a cycle. A cycle means that neither file can be
understood or tested alone.

Remedy: Merge the files, or move the shared code to a third file.

Topics in `lib/` and `app/lib/` do not import each other in a cycle either. For
example, a file in `dataset/` imports `sidecar/`, and another file in `sidecar/`
imports `dataset/`. No single file reaches itself in that case.

### Layers

Every directory directly under `app/` names a layer. None names a feature,
because a helper shared by two features would have no obvious home. `lib/`
knows nothing about Adacta. Each of its direct children has the boundaries of a
standalone project. `app/lib/` knows the domain, for example the `#01`
labelling of samples.

A file imports only what its layer may know.

| Files in          | May import                            |
| ----------------- | ------------------------------------- |
| `lib/`            | `lib/`                                |
| `app/lib/`        | `app/lib/`, `lib/`                    |
| `app/services/`   | `app/services/`, `app/lib/`, `lib/`   |
| `app/components/` | `app/components/`, `app/lib/`, `lib/` |
| `app/routes/`     | all of `app/`, `lib/`                 |

Remedy: Pass the value in as an argument, move the shared code down one layer, or move
the file to the layer that it needs.

### Private files

A file in `X/internal/` is imported only from inside `X/` and by tests. For
example, `app/lib/pid/internal/route.ts` can be imported by
`app/lib/pid/trace.ts`. It cannot be imported by `app/lib/dataset/csv.ts`.

A file in a directory that nothing outside the directory imports belongs in
`internal/` of that directory. Tests do not count as importers.

### No re-exports

A file does not pass on values from another file. Callers import the file that
defines the value. The directory listing therefore shows what exists.

## Files

### One export names the file

A file with one value export is named exactly after that export. For example,
`traceGas.ts` exports `traceGas`, and `SampleTable.tsx` exports `SampleTable`.

### Several exports name a topic

A file with several value exports has a topic as its name, in kebab case. For
example, `app/lib/dates.ts` and `app/lib/pid/history.ts`. Such files exist only
in `lib/` and `app/lib/`. In other directories, each export has its own file.

The case of a file name therefore shows what the file is.

### Library directories

Every direct child of `lib/` and `app/lib/` is a topic. A topic is a directory
or a file with several value exports. A function without a topic goes in a file
in `utils/`. In JavaScript, every file is a module. These rules therefore say
"topic" for this larger unit.

### Default exports

A file has a default export only when a framework or a tool requires it. Route
files are an example.

The default export of a route is named for its file. Join the segments in
PascalCase after dropping the `$` of a parameter, the leading `_` of `_index`
and of a pathless layout, the trailing `_` that opts out of the parent layout,
and the brackets around an escaped literal. For example,
`samples.$batchSlug_.edit.tsx` exports `SamplesBatchSlugEdit`. Add no `Route`
or `Page` suffix.

### Length

A file has at most 300 lines of code, not counting comments and blank lines.
Move a part that has its own topic to another file. A helper moves to
`internal/`.

## Services

### Managers

A service that owns the writes of a domain area is named after the area with
the suffix `Manager`. For example, `NoteManager` adds, edits, and archives
notes. Other services, such as `EmailSender`, provide infrastructure.

Rows that are written together in one batch belong to one manager. For example,
a note is written as a `Note` row and one `NoteAttachment` row for each file.
All of these rows belong to `NoteManager`.

## Routes and components

A route file keeps its `meta`, `loader`, `action`, and default component
together. The default component shows the structure of the page. Move a section
that corresponds to a concept visible to the user, such as a sample table, to
`app/components/` when that makes the route easier to read. Routes are files
because the file name is the URL.

A route reads the database with its own queries. A query selects only the
columns the page shows, in the shape the component reads. Joins, filters, and
limits run in SQL. For example, the name of a record's creator comes from a
join on `User`. A query moves out of the route when a second route needs it. It
then moves to a file with a natural place in the repository, for example a view
in `drizzle/schema/`. Such a file does not go in `app/services/`.

Components under `app/components/` receive data and request state through
props. They do not access databases, service containers, route parameters, or
request contexts, and they do not export loaders or actions.

One exception applies to the options of a form field. A component loads them
from a resource route when the user first focuses the field, and the loader of
the page does not read them. For example, `UserSelect` loads the list of users
then. The page therefore reads no list that nobody opens.

## Placement of new functions

1. A helper starts in the file that needs it, as a `function` below the exports.
   A reader then sees the public part first.
2. When a test is warranted, the function is exported. In a topic file, nothing
   else changes. In any other file, the function moves to its own file in
   `internal/` near its consumer. A route cannot be a directory. Its helpers go
   to `app/routes/internal/`.
3. When a consumer outside the directory appears, the function is promoted. It
   moves to the nearest place that both consumers may import and that its layer
   allows. For example, a file moves from `app/lib/pid/internal/` to
   `app/lib/pid/`. A pure function moves from a directory in `app/components/`
   to a topic in `app/lib/`. A function with JSX moves to `app/components/`.
4. A function moves to `lib/` when it no longer names anything from the
   laboratory. For example, `slugify` turns any text into a URL segment.
   It is therefore a candidate for `lib/`.

## Recommendations

The following are suggestions for a developer to weigh. A check reports them
without failing.

- Entries of a directory that share a first word belong in a directory with that
  name. For example, the `PID*` files in `app/components/` belong in
  `app/components/pid/`.
- A topic file is not named after one of its exports. If the other exports only
  support that one, make them private and name the file after the export.
- A directory is named after a topic and not after a file that it contains.
  `pid/PIDEditor.tsx` follows this. `PIDEditor/PIDEditor.tsx` does not.
- A file in `utils/` has no topic. A file whose name shares a word with a topic
  belongs in that topic.
