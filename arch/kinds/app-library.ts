/**
 * The library class in `app/lib/`: the pure functions without a kind of their
 * own. A library file is a topic file with several exports and a name in kebab
 * case, or it has one export named after the file. For example, `dates.ts` and
 * `sample-names.ts`.
 *
 * `app/lib/` is the last fallback home of placement, so the importers decide
 * where a helper goes.
 */
import { within, type FileKind } from "../file-kind.ts";
import { libraryChecks } from "./internal/libraryChecks.ts";

export const kind = {
	name: "library" as const,
	placement: "helper",
	home: "app/lib",
	owns: (path) => within(path, "app/lib"),
	detects: () => true,
	shapeChecks: libraryChecks,
	entryPoint: false,
	mayImport: ["app/lib", "lib"],
} satisfies FileKind;
