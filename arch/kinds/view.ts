/**
 * The view kind. A view is a value export created with `sqliteView()`. Its
 * home is `drizzle/views/`. drizzle-kit loads each view by a glob in
 * `drizzle/config.ts`, so no file needs to import it.
 */
import { ordinaryChecks } from "../conventions/checks.ts";
import type { FileKind } from "../file-kind.ts";
import { createdBy } from "../graph/createdBy.ts";

export const kind = {
	name: "view" as const,
	placement: "anchored",
	home: "drizzle/views",
	owns: (path) => /^drizzle\/views\/(?!internal\/).+\.[tj]sx?$/.test(path),
	detects: (file) => file.exports.some(({ initializer }) => createdBy(initializer, "sqliteView")),
	shapeChecks: ordinaryChecks,
	entryPoint: true,
	unlayered: true,
} satisfies FileKind;
