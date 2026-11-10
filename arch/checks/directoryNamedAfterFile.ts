import { basename, dirname } from "node:path";

import type { Check } from "./Check.ts";

/**
 * A directory in `app/` is not named after a file that it contains. For
 * example, `PIDEditor/PIDEditor.tsx` is reported. Case and hyphens are ignored.
 * `lib/` is not checked, because each child is a small project that is often
 * named after its main class.
 */
export const directoryNamedAfterFile: Check = {
	name: "directory-named-after-file",
	level: "recommend",
	advice:
		'A directory names a topic and not one of its files. Choose the word that the files have in common. For example, pid/PIDEditor.tsx follows this. See "Recommendations" in CONVENTIONS.md.',

	run(files) {
		return files
			.filter(({ path }) => path.startsWith("app/"))
			.filter(({ path }) => {
				return (
					simplified(basename(path).replace(/\.tsx?$/, "")) === simplified(basename(dirname(path)))
				);
			})
			.map(({ path }) => ({ file: dirname(path), detail: `contains ${basename(path)}` }));
	},
};

function simplified(name: string) {
	return name.replaceAll("-", "").toLowerCase();
}
