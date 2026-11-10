import type { Rule } from "../Rule.ts";
import { collectValueExports } from "../collectValueExports.ts";

/**
 * A file directly in a library directory is a topic and has several value
 * exports or none. For example, `slugify.ts` with one exported function is
 * reported. Types do not count.
 */
export const noSingleExport: Rule = {
	meta: {
		type: "problem",
		messages: {
			single:
				'A file directly in this directory is a topic with several exports. Move this export into a topic with the same subject, or into a file in utils/. See "Library directories" in CONVENTIONS.md.',
		},
	},

	create(context) {
		return collectValueExports((names, node) => {
			if (names.length === 1) context.report({ node, messageId: "single" });
		});
	},
};
