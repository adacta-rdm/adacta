# Placement

Placement computes where each file belongs. It moves nothing. It reads each
file once, against the current locations of the other files, so that a finding
names the next move.

- A file of an anchored kind belongs in the home of its kind, however many
  files import it.
- A helper belongs in the internal location of its importers. A route keeps
  its helpers in the directory of its first URL segment. A file inside an
  `internal/` directory keeps its helpers beside itself. Any other file keeps
  them in `internal/` beside itself.
- A helper that importers in several topics of one first URL segment use stays
  in its topic.
- A helper of several importers in one home belongs in the shared location of
  that kind, for example `app/services/internal/`.
- Otherwise a helper belongs in the first fallback home that detects it, in the
  order database queries, hooks, components, library. Within one fallback home,
  it stays in the nearest common directory of its importers.
- Type imports count as importers. Tests do not.
- A test belongs in `__tests__/` beside the file it tests and is named after
  it. For example, `app/lib/__tests__/dates.test.ts` tests `app/lib/dates.ts`.

The kinds and their locations are described in [kinds/](../kinds/README.md).
