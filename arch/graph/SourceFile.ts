import type ts from "typescript";

/**
 * A value that a file exports. Types do not count.
 */
export type ValueExport = {
	name: string;
	node: ts.Node;

	/**
	 * A class whose name ends in `Error` and that extends another class. It does
	 * not count as an export beside another value, because it belongs to the
	 * file that throws it.
	 */
	errorClass: boolean;
	initializer?: ts.Expression;
};

/**
 * A source file as the architecture tests see it. Paths are relative to the
 * repository. For example, `app/lib/dates.ts`.
 */
export type SourceFile = {
	path: string;

	/**
	 * The files of the repository that this file imports.
	 */
	imports: string[];

	/**
	 * The files of the repository that this file imports values from. For
	 * example, `import type { A } from "./a.ts"` is left out.
	 */
	valueImports: string[];

	source: ts.SourceFile;

	/**
	 * The value exports. Error classes are left out when the file exports
	 * another value.
	 */
	exports: ValueExport[];

	/**
	 * Declarations of the form `export * from "./a.ts"`.
	 */
	wildcards: ts.ExportDeclaration[];

	/**
	 * Declarations that pass on values of another file, for example
	 * `export { a } from "./a.ts"`.
	 */
	reExports: ts.ExportDeclaration[];
};
