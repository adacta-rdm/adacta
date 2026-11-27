/**
 * The database table kind. A database table is a value export created with
 * `sqliteTable`. Its home is `drizzle/schema/`. drizzle-kit loads each table by
 * a glob in `drizzle/config.ts`, so no file needs to import it.
 */
import { ordinaryChecks } from "../conventions/checks.ts";
import type { FileKind } from "../file-kind.ts";
import type { SourceFile } from "../graph/SourceFile.ts";
import { createdBy } from "../graph/createdBy.ts";

export const kind = {
	name: "table" as const,
	placement: "anchored",
	home: "drizzle/schema",
	owns: (path) => /^drizzle\/schema\/(?!internal\/).+\.[tj]sx?$/.test(path),
	detects: (file) => dbTables(file).length > 0,
	shapeChecks: ordinaryChecks,
	entryPoint: true,
	unlayered: true,
} satisfies FileKind;

/**
 * Returns the names of the tables that a file exports. For example,
 * `export const Sample = sqliteTable("Sample", {…})` returns `["Sample"]`.
 */
function dbTables(file: SourceFile): string[] {
	return file.exports
		.filter(({ initializer }) => createdBy(initializer, "sqliteTable"))
		.map(({ name }) => name);
}
