import { basename } from "node:path";

import { ordinaryChecks } from "../conventions/checks.ts";
import { within, type FileKind } from "../file-kind.ts";

/**
 * A database query. A shared row type does not read the database, so only
 * value imports count.
 */
export const kind = {
	name: "helper" as const,
	placement: "helper",
	home: "drizzle/queries",
	owns: (path) => within(path, "drizzle/queries"),
	detects: (file) =>
		file.valueImports.some(
			(path) =>
				basename(path) === "ApplicationDatabase.ts" ||
				path.startsWith("drizzle/schema/") ||
				path.startsWith("drizzle/views/"),
		),
	shapeChecks: ordinaryChecks,
	entryPoint: false,
	unlayered: true,
} satisfies FileKind;
