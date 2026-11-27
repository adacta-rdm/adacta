import { within, type FileKind } from "../file-kind.ts";

/**
 * The components of the Catalyst UI kit. They are vendored, so the repository
 * does not check their shape.
 */
export const kind = {
	name: "catalyst-ui" as const,
	placement: "outside",
	home: "app/catalyst-ui",
	owns: (path) => within(path, "app/catalyst-ui"),
	shapeChecks: [],
	entryPoint: false,
} satisfies FileKind;
