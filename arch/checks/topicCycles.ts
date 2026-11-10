import { stronglyConnected } from "../graph/stronglyConnected.ts";
import type { Check } from "./Check.ts";

/**
 * Topics in `lib/` and `app/lib/` do not import each other in a cycle. For
 * example, a file in `dataset/` that imports `sidecar/` and another file in
 * `sidecar/` that imports `dataset/` are reported. No single file reaches
 * itself in that case, so the check of file cycles does not report it.
 */
export const topicCycles: Check = {
	name: "topic-cycles",
	level: "warn",
	advice:
		'These topics import each other, so they are one topic in two places. Merge them, or move the shared code so that imports go in one direction. See "No import cycles" in CONVENTIONS.md.',

	run(files) {
		const edges = new Map<string, Set<string>>();

		for (const { path, imports } of files) {
			const topic = topicOf(path);
			if (!topic) continue;

			const targets = edges.get(topic) ?? new Set();
			edges.set(topic, targets);

			for (const target of imports.map(topicOf)) {
				if (target && target !== topic) targets.add(target);
			}
		}

		return stronglyConnected(edges).map((group) => {
			const members = new Set(group);
			const sorted = [...group].sort();

			const listed = sorted.flatMap((topic) =>
				[...edges.get(topic)!]
					.filter((target) => members.has(target))
					.sort()
					.map((target) => `${topic} imports ${target}`),
			);

			return { file: sorted[0]!, detail: listed.join("; ") };
		});
	},
};

/**
 * Returns the topic that holds a path. For example, `app/lib/pid/undo.ts`
 * returns `app/lib/pid`, and `app/lib/dates.ts` returns `app/lib/dates`. A path
 * outside the libraries returns undefined.
 */
function topicOf(path: string) {
	return /^(?:app\/)?lib\/[^/]+/.exec(path)?.[0].replace(/\.tsx?$/, "");
}
