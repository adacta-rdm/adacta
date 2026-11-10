import { basename } from "node:path";

import type { Check } from "./Check.ts";

/**
 * A topic file in `app/lib/` is not named after one of its exports. For
 * example, `adjacent-findings.ts` with an export `adjacentFindings` is reported.
 */
export const topicNamedAfterExport: Check = {
	name: "topic-named-after-export",
	level: "recommend",
	advice:
		'A file with several exports names a topic. If the other exports only support the export with the name of the file, make them private or move them to internal/, and name the file after the export. Otherwise choose a name for the topic. See "Recommendations" in CONVENTIONS.md.',

	run(files) {
		return files.flatMap(({ path, valueExports }) => {
			if (!path.startsWith("app/lib/") || valueExports.length < 2) return [];

			const name = basename(path)
				.replace(/\.tsx?$/, "")
				.replaceAll("-", "")
				.toLowerCase();
			const match = valueExports.find((value) => value.toLowerCase() === name);
			if (!match) return [];

			return [{ file: path, detail: `exports ${match}` }];
		});
	},
};
