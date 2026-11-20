# Seed presets

`bun run seed:load [preset]` deletes the local data and loads one directory
under `presets/`. The default preset is `demo`. The users come from `users/`.
The development user is the creator of the seeded catalog records and images.

## Inventory

Each file in `presets/<preset>/inventory/` describes a rig or an equipment
unit. Its `kind` selects the table.

- A rig has its own `name`. Equipment has no name. It names a product by the
  manufacturer directory and the product file, for example
  `{ "product": "mettler-toledo/xs205" }`. An unknown product stops the seed.
- The name of the rig or the product gives the slug. See
  [drizzle/README.md](../drizzle/README.md#slugs).
- The optional `location` has `building`, `room`, and `position`, all as text.
  For example: `{ "building": "B3", "room": "101a", "position": "Bench 2" }`.
  An item without a fixed place has no `location`.

## Diagrams

A diagram node can link to equipment with the file name of the inventory item,
without `.json`. For example, `"equipment": "pressure-sensor"` links the
symbol to `inventory/pressure-sensor.json`.

## Catalog

- A new product needs only a name and a product number. All other fields are
  optional.
- A channel or a specification line can have a `quantityKind`, for example
  `{ "name": "Maximum inlet pressure", "value": "10 bar", "quantityKind": "Pressure" }`.
  The kind must be a key of `QUANTITY_KINDS` in `app/lib/quantities.ts`. An
  unknown kind stops the seed.

## Catalog images

Each manufacturer directory has `manufacturer.json`, optional `products/` and
`series/` directories, and its image files.

- `logo` and `image` name paths relative to the manufacturer directory, for
  example `"logo": "images/manufacturer-logo.svg"`.
- A series can name an image under `shared`. The image of a product has
  priority over the image of its series.
- The seed stores each image once per manufacturer as an original file. For
  example, `images/controller.webp` and `./images/controller.webp` give one
  file.
- The extension sets the media type, without regard to case:

| Extensions      | Media type      |
| --------------- | --------------- |
| `.png`          | `image/png`     |
| `.jpg`, `.jpeg` | `image/jpeg`    |
| `.webp`         | `image/webp`    |
| `.gif`          | `image/gif`     |
| `.svg`          | `image/svg+xml` |

An unsupported extension or a missing file stops the seed. The error names the
image path and the JSON record.
