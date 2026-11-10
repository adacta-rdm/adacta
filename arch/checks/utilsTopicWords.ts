import { basename } from "node:path";

import type { Check } from "./Check.ts";
import { nameWords } from "./nameWords.ts";

const library = "app/lib/";
const utils = `${library}utils/`;

/**
 * A file in `app/lib/utils/` shares no word of its name with a topic in
 * `app/lib/`. For example, `note-form-data.ts` is reported when a topic `notes`
 * exists. A final "s" is ignored.
 */
export const utilsTopicWords: Check = {
	name: "utils-topic-words",
	level: "recommend",
	advice:
		'A file in utils/ has no topic. These names share a word with a topic, so the file may belong there. Move it into that topic. See "Recommendations" in CONVENTIONS.md.',

	run(files) {
		const topics = [
			...new Set(
				files
					.filter(({ path }) => path.startsWith(library) && !path.startsWith(utils))
					.map(({ path }) =>
						path
							.slice(library.length)
							.split("/")[0]!
							.replace(/\.tsx?$/, ""),
					),
			),
		];

		return files
			.filter(({ path }) => path.startsWith(utils))
			.flatMap(({ path }) => {
				const words = singularWords(basename(path).replace(/\.tsx?$/, ""));

				return topics
					.filter((topic) => singularWords(topic).some((word) => words.includes(word)))
					.map((topic) => ({ file: path, detail: `shares a word with ${topic}` }));
			});
	},
};

function singularWords(name: string) {
	return nameWords(name).map((word) => word.replace(/s$/, ""));
}
