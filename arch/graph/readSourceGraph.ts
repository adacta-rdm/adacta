import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";

import ts from "typescript";

import type { SourceFile } from "./SourceFile.ts";

// Code outside app/ and lib/ follows no rule of its own, but it counts as a
// consumer. For example, a seed script may be the only user of a function.
const sourceDirectories = ["app", "lib", "runtimes", "seed", "scripts", "e2e", "drizzle"];

/**
 * Reads the imports and exports of every source file below the directories
 * without running any code. For example, a tree with 500 files takes about
 * 100 ms. Tests and declaration files are left out.
 */
export function readSourceGraph(root: string, directories = sourceDirectories): SourceFile[] {
	const paths = directories.flatMap((directory) => sourcePaths(root, directory));
	const known = new Set(paths);

	return paths.map((path) => readSourceFile(root, path, known));
}

function sourcePaths(root: string, directory: string) {
	return readdirSync(join(root, directory), { recursive: true, encoding: "utf8" })
		.filter((file) => /\.tsx?$/.test(file) && !file.endsWith(".d.ts"))
		.filter((file) => !/(^|\/)__tests__\//.test(file) && !/\.test\.tsx?$/.test(file))
		.map((file) => join(directory, file));
}

function readSourceFile(root: string, path: string, known: Set<string>): SourceFile {
	const source = readFileSync(join(root, path), "utf8");
	const loader = path.endsWith("x") ? "tsx" : "ts";

	// Bun drops type-only imports from its scan. preProcessFile keeps them.
	const { exports: valueExports } = new Bun.Transpiler({ loader }).scan(source);
	const specifiers = ts.preProcessFile(source, true, true).importedFiles;

	const imports = specifiers.flatMap(({ fileName }) => {
		const target = resolveImport(root, path, fileName, known);

		return target ? [target] : [];
	});

	return { path, valueExports, imports: [...new Set(imports)] };
}

/**
 * Returns the imported file relative to the repository. For example,
 * `~/app/lib/dates` returns `app/lib/dates.ts`. A package has no file in the
 * repository and returns undefined.
 */
function resolveImport(root: string, importer: string, specifier: string, known: Set<string>) {
	let base: string;
	if (specifier.startsWith("~/")) {
		base = specifier.slice(2);
	} else if (specifier.startsWith(".")) {
		base = relative(root, resolve(root, dirname(importer), specifier));
	} else {
		return undefined;
	}

	return [base, `${base}.ts`, `${base}.tsx`].find((candidate) => known.has(candidate));
}
