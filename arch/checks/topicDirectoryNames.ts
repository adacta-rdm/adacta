import { dirname } from "node:path";

import type { Check } from "./Check.ts";

/**
 * A directory in `lib/` or `app/lib/` has a kebab-case name. For example,
 * `app/lib/pidHistory/` is reported. Lint sees file names only.
 */
export const topicDirectoryNames: Check = {
	name: "topic-directory-names",
	level: "warn",
	advice:
		'A directory in lib/ or app/lib/ names a topic in kebab case, so its name differs at once from a file named after an export. Rename the directory. See "Library directories" in CONVENTIONS.md.',

	run(files) {
		const directories = new Set(
			files
				.map(({ path }) => /^(?:app\/)?lib\/.+(?=\/)/.exec(dirname(path) + "/")?.[0])
				.filter((directory) => directory !== undefined),
		);

		return [...directories]
			.filter((directory) => {
				const parts = directory.replace(/^(?:app\/)?lib\//, "").split("/");

				return parts.some((part) => !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(part));
			})
			.map((directory) => ({ file: directory, detail: "is not in kebab case" }));
	},
};
