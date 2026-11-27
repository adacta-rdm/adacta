# `lib`

Modules that know nothing about Adacta. Each direct child could be a separate
project.

- A module in `lib/` imports only runtime APIs, third-party packages, and other
  modules in `lib/`. It imports nothing from another top-level directory of
  this repository.
- Values and collaborators that belong to Adacta come in through the public API
  of the module.
- The public API and the tests of a module make sense without knowledge of
  Adacta.

## File conventions

Direct files name topics in kebab case and have several value exports or none.
Within a topic directory, a file with one value export is named after it. A
file with several exports has a kebab-case topic name. Values are imported from
their defining files. Error classes beside another export do not count. Test
files are exempt from these rules.
