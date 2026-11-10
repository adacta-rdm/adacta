import { stronglyConnected } from "../graph/stronglyConnected.ts";
import type { Check } from "./Check.ts";

/**
 * A file does not reach itself through its imports. For example, `a.ts` and
 * `b.ts` that import each other are reported once. Type imports count. Files
 * outside `app/` and `lib/` are not checked.
 */
export const importCycles: Check = {
	name: "import-cycles",
	level: "warn",
	advice:
		'These files import each other, so neither can be understood or tested alone. Type imports count. Merge the files, or move the shared code to a third file so that imports go in one direction. See "No import cycles" in CONVENTIONS.md.',

	run(files) {
		const edges = new Map(
			files
				.filter(({ path }) => /^(app|lib)\//.test(path))
				.map(({ path, imports }) => [path, imports]),
		);

		return stronglyConnected(edges).map((group) => {
			const members = new Set(group);
			const sorted = [...group].sort();

			const listed = sorted.flatMap((path) =>
				edges
					.get(path)!
					.filter((target) => members.has(target))
					.sort()
					.map((target) => `${path} imports ${target}`),
			);

			return { file: sorted[0]!, detail: listed.join("; ") };
		});
	},
};
