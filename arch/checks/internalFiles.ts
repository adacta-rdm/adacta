import type { Check } from "./Check.ts";

/**
 * A file in a directory of `app/lib/` or `app/components/` that nothing outside
 * the directory imports is in `internal/`. For example, a file that only
 * `app/lib/pid/` imports is reported unless its path contains `internal`.
 * Tests are not in the graph and do not count as importers.
 */
export const internalFiles: Check = {
	name: "internal-files",
	level: "warn",
	advice:
		'Nothing outside the directory imports these files, so they are private. Move each file to internal/ of its directory. Tests may still import it. See "Private files" in CONVENTIONS.md.',

	run(files) {
		return files.flatMap(({ path, valueExports }) => {
			const directory = /^app\/(lib|components)\/[^/]+(?=\/)/.exec(path)?.[0];
			if (!directory || valueExports.length === 0 || path.includes("/internal/")) return [];

			const isImportedFromOutside = files.some(
				(other) => !other.path.startsWith(`${directory}/`) && other.imports.includes(path),
			);
			if (isImportedFromOutside) return [];

			return [{ file: path, detail: `no file outside ${directory} imports it` }];
		});
	},
};
