import { type FileKind } from "../file-kind.ts";

/**
 * The configuration of the tools in the root directory, such as
 * `vite.config.ts`. Every source file directly in the root directory is one.
 * The tools load it, and it loads the plugins of `lib/` and the helpers of
 * `scripts/`.
 */
export const kind = {
	name: "config" as const,
	placement: "outside",
	owns: (path) => /^[^/]+\.tsx?$/.test(path),
	shapeChecks: [],
	entryPoint: true,
	unlayered: true,
} satisfies FileKind;
