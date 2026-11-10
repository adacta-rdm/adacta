import type { Check } from "./Check.ts";
import { nameWords } from "./nameWords.ts";

// The smallest group that is reported. The libraries hold topics, so two
// entries with one word already form a topic. A component name is often a
// common word. For example, ListPanel and ListTable need no directory.
const minimumGroups: Record<string, number> = {
	"app/lib": 2,
	lib: 2,
	"app/components": 3,
};

/**
 * Entries of a directory that share a first word belong in a directory with
 * that name. For example, `pid-trace.ts` and `pid-layout.ts` in `app/lib/`
 * belong in `app/lib/pid/`.
 */
export const sharedFirstWord: Check = {
	name: "shared-first-word",
	level: "recommend",
	advice:
		'These entries share a first word. A repeated prefix shows that a directory is missing. Move them to a directory with that name, and drop the word from the file names where it repeats. See "Recommendations" in CONVENTIONS.md.',

	run(files) {
		return Object.entries(minimumGroups).flatMap(([directory, minimum]) => {
			const groups = new Map<string, Set<string>>();

			for (const { path } of files) {
				if (!path.startsWith(`${directory}/`)) continue;

				const entry = path
					.slice(directory.length + 1)
					.split("/")[0]!
					.replace(/\.tsx?$/, "");
				const word = nameWords(entry)[0]!;

				groups.set(word, (groups.get(word) ?? new Set()).add(entry));
			}

			return [...groups]
				.filter(([, entries]) => entries.size >= minimum)
				.map(([word, entries]) => ({
					file: directory,
					detail: `${word}: ${[...entries].sort().join(", ")}. Move them to ${directory}/${word}/.`,
				}));
		});
	},
};
