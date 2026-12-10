# TSRC

TSRC makes runtime validators from TypeScript declarations. The TypeScript
declaration is the only definition of the data. There is no separate schema, and
the validators have no runtime dependencies.

## Usage

Export a named interface, type alias, or enum:

```ts
// lib/api/Job.ts
export interface Job {
	id: string;
	state: "queued" | "running" | "complete";
	tags?: string[];
}
```

Import its helpers from the generated module. The path of the generated module
is the path of the source module, after the prefix `@/tsrc`:

```ts
import { assertJob, castJob, isJob } from "@/tsrc/lib/api/Job";

const value: unknown = JSON.parse(input);

if (isJob(value)) value.state;
```

| Helper             | Result                                                                         |
| ------------------ | ------------------------------------------------------------------------------ |
| `isJob(value)`     | A type predicate                                                               |
| `assertJob(value)` | Narrows the argument, or throws an `Error`                                     |
| `castJob(value)`   | Returns the narrowed value, or throws an `Error`. It does not change the value |

Then run the generator:

```sh
bun run build:tsrc
```

- TSRC makes only the validators that the code imports. Add the import first.
- The narrowed type is `Jsonify<T>` from `type-fest`, the serialized form of the
  source type.

## Configuration

TSRC reads the optional `tsrc` field from `package.json`:

```jsonc
{
	"tsrc": {
		"moduleName": "@/tsrc",
		"ignore": ["lib/database/Ids.ts"],
	},
}
```

- `moduleName` is the output directory and the import prefix. The default is
  `@/tsrc`.
- `ignore` lists source files or directories, relative to the project root.
- The nearest `tsconfig.json` must include the source files and the generated
  `index.d.ts`, and its `paths` must resolve the prefix. The bundler must
  resolve the same alias.

## Supported types

TSRC checks the structure of JSON data.

- Supported: `string`, `number`, `boolean`, `null`, literal types, objects with
  required or optional properties, string index signatures, arrays, tuples,
  unions, intersections, recursive object types, and generic types inside a
  concrete root type.
- Object checks are exact. An undeclared key fails, unless a string index
  signature accepts it.
- `unknown` and `any` accept all values. `never` rejects all values.
- Not supported, because JSON cannot hold them: `bigint`, `symbol`, functions,
  `Date`, `Map`, `Set`, `WeakMap`, `WeakSet`, `RegExp`, `Promise`,
  `ArrayBuffer`, and `DataView`. Generation stops if a validator needs one.
- A root validator must be an exported, top-level, named, non-generic interface,
  type alias, or enum. TSRC does not follow re-exports.
