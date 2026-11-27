import { within } from "../file-kind.ts";
/**
 * The layer rule for imports. A file of a layer imports only the layers below
 * it. For example, a file in `app/lib/` may not import a file in
 * `app/services/`. oxlint checks that files do not import each other in a
 * cycle.
 */
import type { SourceFile } from "../graph/SourceFile.ts";
import { isTestCode } from "../kinds/internal/isTestCode.ts";
import { kindOf, kinds } from "../registry.ts";

/**
 * The layers: each home with the homes its files may import. The entries of
 * the registry state them. A file outside every layer may import everything.
 * For example, a route.
 */
const layers = kinds.flatMap(({ home, mayImport }) =>
	home && mayImport ? [{ home, mayImport }] : [],
);

/**
 * Returns a message for each import that its layer may not know. For example,
 * a file in `app/lib/` may not import a file in `app/services/`. Files in other
 * directories and tests are not checked.
 */
export function findLayerBreaks(files: SourceFile[]): string[] {
	return files
		.filter(({ path }) => !isTestCode(path))
		.flatMap(({ path, imports }) => {
			const layer = layers.find(({ home }) => within(path, home));
			if (!layer) return [];

			const allowed = layer.mayImport.map((home) => `${home}/`);
			return (
				imports
					// Every layer may import the classes that belong to no layer.
					.filter((target) => !kindOf(target).unlayered)
					.filter((target) => !layer.mayImport.some((home) => within(target, home)))
					.map(
						(target) =>
							`${path} imports ${target}. A file in ${layer.home}/ imports only ${allowed.join(", ")}. Pass the value in as an argument, move the shared code down one layer, or move the file to the layer that it needs.`,
					)
			);
		});
}
