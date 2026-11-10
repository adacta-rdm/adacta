import type { Check } from "./Check.ts";

const marker = "/internal/";

/**
 * A file in `X/internal/` is imported only from inside `X/`. For example,
 * `app/lib/pid/internal/route.ts` cannot be imported from `app/lib/dataset/`.
 * Tests are not in the graph and may import it.
 */
export const privateFiles: Check = {
	name: "private-files",
	level: "warn",
	advice:
		'A file in X/internal/ is private to X/. Promote it: move it out of internal/ to the nearest place that both files may import and that its layer allows. See "Private files" in CONVENTIONS.md.',

	run(files) {
		return files.flatMap(({ path, imports }) =>
			imports
				.filter((target) => {
					const end = target.lastIndexOf(marker);

					return end !== -1 && !path.startsWith(`${target.slice(0, end)}/`);
				})
				.map((target) => ({ file: path, detail: `imports ${target}` })),
		);
	},
};
