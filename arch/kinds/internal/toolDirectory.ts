import type { ShapeCheck } from "../../conventions/checks.ts";
import { within, type FileKind } from "../../file-kind.ts";

/**
 * A top-level directory that a tool loads, for example `scripts/`, which Bun
 * runs. Its files are entry points, placement leaves them alone, and every
 * layer may import them. The name of the class is the name of the directory.
 */
export function toolDirectory<Name extends string>(name: Name, shapeChecks: ShapeCheck[]) {
	return {
		name,
		placement: "outside",
		home: name,
		owns: (path: string) => within(path, name),
		shapeChecks,
		entryPoint: true,
		unlayered: true,
	} satisfies FileKind;
}
