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
