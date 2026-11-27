import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";

import { sourceDirectories } from "../registry.ts";
import type { SourceFile } from "./SourceFile.ts";
import { parseSourceFile } from "./parseSourceFile.ts";

const cache = new Map<string, SourceFile[]>();

/**
 * Reads the imports and exports of every source file below the directories
 * without running any code. Tests are included. Declaration files
 * are left out. Every architecture test reads the files through this function.
 * The directories are the ones that the homes of the registry lie in. Code
 * outside `app/` counts as a consumer. For example, a seed script may be the
 * only user of a function.
 */
export function readSourceGraph(root: string, directories = sourceDirectories): SourceFile[] {
	// Bun runs all test files in one process. The tests therefore read the files
	// once.
	const key = `${root}\n${directories.join("\n")}`;
	const cached = cache.get(key);
	if (cached) return cached;

	const paths = [
		...sourcePaths(root, "."),
		...directories.flatMap((directory) => sourcePaths(root, directory, true)),
	];
	const known = new Set(paths);

	const files = paths.map((path) =>
		parseSourceFile(path, readFileSync(join(root, path), "utf8"), (specifier) =>
			resolveImport(root, path, specifier, known),
		),
	);
	cache.set(key, files);

	return files;
}

// The files directly in the root directory are the configuration of tools such
// as Vite. They load code from `lib/` and `scripts/`, so they count too.
function sourcePaths(root: string, directory: string, recursive = false) {
	return readdirSync(join(root, directory), { recursive, encoding: "utf8" })
		.filter((file) => /\.tsx?$/.test(file) && !file.endsWith(".d.ts"))
		.map((file) => (directory === "." ? file : join(directory, file)));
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
