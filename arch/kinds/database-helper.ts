import { ordinaryChecks } from "../conventions/checks.ts";
import { within, type FileKind } from "../file-kind.ts";

/**
 * Every other file of `drizzle/`. Every layer may import the database.
 */
export const kind = {
	name: "helper" as const,
	placement: "helper",
	owns: (path) => within(path, "drizzle"),
	shapeChecks: ordinaryChecks,
	entryPoint: false,
	unlayered: true,
} satisfies FileKind;
