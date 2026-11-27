/**
 * Finds code that nothing uses. A file is alive when it is an entry point, or
 * when a living file imports it. Production code and test code are two sides.
 * An import makes a file alive only from its own side: a file that only tests
 * import is dead, as is a chain of files behind a dead file. Test code is the
 * tests and their support code. For example, `app/testUtils/api.ts` is alive
 * when a test imports it, but the helper that it imports is not. The classes
 * state their entry points. For example, React Router loads a route, so no file
 * needs to import it.
 */
import type { SourceFile } from "../graph/SourceFile.ts";
import { isTestCode } from "../kinds/internal/isTestCode.ts";
import { kindOf, type ClassifiedKind } from "../registry.ts";

/**
 * Returns one message for each dead file.
 */
export function findDeadFiles(files: SourceFile[]): string[] {
	const byPath = new Map(files.map((file) => [file.path, file]));
	const alive = new Set<string>();

	const entryPoints = files.filter(({ path }) => isEntryPoint(kindOf(path), path));
	spread(entryPoints, byPath, alive);

	return files
		.filter(({ path }) => !alive.has(path))
		.map(({ path }) => path)
		.sort()
		.map(
			(path) =>
				`${path}: No file outside tests uses it, and it is no entry point. Delete it with its tests, or import it where it is needed.`,
		);
}

function isEntryPoint({ entryPoint }: ClassifiedKind, path: string): boolean {
	return typeof entryPoint === "function" ? entryPoint(path) : entryPoint;
}

/**
 * Marks the files that the roots import, and the files that those import, as
 * alive. A file makes only the files of its own side alive.
 */
function spread(roots: SourceFile[], byPath: Map<string, SourceFile>, alive: Set<string>) {
	const queue = [...roots];
	for (const file of roots) alive.add(file.path);

	for (const file of queue) {
		for (const imported of file.imports) {
			const target = byPath.get(imported);
			if (!target || alive.has(imported) || isTestCode(imported) !== isTestCode(file.path))
				continue;

			alive.add(imported);
			queue.push(target);
		}
	}
}
