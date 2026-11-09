import type { Rule } from "../Rule.ts";
import { countValueExports } from "../countValueExports.ts";

/**
 * A file directly in a lib directory is a module and has several value
 * exports or none. For example, `slugify.ts` with one exported function is
 * reported. Types do not count.
 */
export const noSingleExport: Rule = {
	meta: {
		type: "problem",
		messages: {
			single:
				"A file directly in this directory is a module with several exports. Move this export into a module on the same topic, or into a file in the utils directory.",
		},
	},

	create(context) {
		return countValueExports((count, node) => {
			if (count === 1) context.report({ node, messageId: "single" });
		});
	},
};
