import { ordinaryChecks } from "../conventions/checks.ts";
import { within, type FileKind } from "../file-kind.ts";

/**
 * Every other file of `app/`, such as the helpers in `internal/` directories.
 * It has no home, so no file falls back to it.
 */
export const kind = {
	name: "helper" as const,
	placement: "helper",
	owns: (path) => within(path, "app"),
	shapeChecks: ordinaryChecks,
	entryPoint: false,
} satisfies FileKind;
