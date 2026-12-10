# Documentation subsystem

The user manual is a set of Markdown files in `app/docs/`. The app shows each
file as a page under `/docs`.

## Adding a page

- Add a Markdown file to `app/docs/` with a `title` in its frontmatter. Add
  `navTitle` if the sidebar needs a shorter label.
- Add its slug to a group in `navigation.ts`. The order of the slugs is the
  order in the sidebar.
- Nothing else is necessary. The route comes from the slug, and the title comes
  from the frontmatter.

## Build-time data

The browser gets no Markdown source. Two Vite plugins in `lib/` read the files
with Markdoc at build time, the same parser that renders the pages:

- `virtual:docs-titles` has only the page titles, for the sidebar. The sidebar
  and the page therefore always show the same title.
- `virtual:docs-search-index` has a FlexSearch index with one entry for each
  page and one for each `##` section. Each entry links to an anchor that the
  page really renders, for example `/docs/inventory#add-equipment`. The browser
  only loads the index and runs the query, so search needs no server.

In development, a change to a Markdown file rebuilds both modules.

The Introduction is at `/docs`. All other pages are at `/docs/<slug>`. `docHref`
in `buildNavigation.ts` holds this rule for the sidebar and the search index.
