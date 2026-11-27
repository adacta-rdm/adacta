import type { ShapeCheck } from "../../conventions/checks.ts";
import type { FileKind } from "../../file-kind.ts";

/**
 * Returns the kind of files with fixed paths. `internalLocation` is the
 * directory where their helpers belong.
 */
export function fixedFiles(paths: string[], internalLocation: string, checks: ShapeCheck[]) {
	return {
		name: "fixed" as const,
		placement: "anchored",
		owns: (path) => paths.includes(path),
		shapeChecks: checks,

		// The framework or a tool loads each of these files by its path.
		entryPoint: true,
		internalLocation: () => internalLocation,
	} satisfies FileKind;
}
