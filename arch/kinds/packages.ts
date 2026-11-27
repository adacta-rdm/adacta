/**
 * The library class in `lib/`, which holds packages of the repository.
 * Placement does not touch them, and they import only `lib/`.
 */
import { within, type FileKind } from "../file-kind.ts";
import { libraryChecks } from "./internal/libraryChecks.ts";

export const kind = {
	name: "library" as const,
	placement: "outside",
	home: "lib",
	owns: (path) => within(path, "lib"),
	shapeChecks: libraryChecks,

	// A package may have a command. For example, `build:tsrc` runs
	// `lib/tsrc/cli.ts`. The other files are used by the files of the repository.
	entryPoint: (path) => /^lib\/[^/]+\/cli\.ts$/.test(path),
	mayImport: ["lib"],
} satisfies FileKind;
