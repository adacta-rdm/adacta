import type { Rule } from "../Rule.ts";
import { collectValueExports } from "../collectValueExports.ts";
import { fileStem } from "../fileStem.ts";

/**
 * A file with one value export is named exactly after that export. For
 * example, `a.ts` with `export function b() {}` is reported. A default export
 * has no name to compare and is not reported.
 */
export const exportNamesFile: Rule = {
	meta: {
		type: "problem",
		messages: {
			mismatch:
				'This file exports only "{{name}}", so its name must be {{name}}. Rename the file, or rename the export if the file name states the purpose better. See "One export names the file" in CONVENTIONS.md.',
		},
	},

	create(context) {
		return collectValueExports((names, node) => {
			const name = names[0];

			if (names.length === 1 && name !== "default" && name !== fileStem(context.filename)) {
				context.report({ node, messageId: "mismatch", data: { name } });
			}
		});
	},
};
