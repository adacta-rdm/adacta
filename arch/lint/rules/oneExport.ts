import type { Rule } from "../Rule.ts";
import { countValueExports } from "../countValueExports.ts";

/**
 * A file has at most one value export. For example,
 * `export const a = 1, b = 2` is reported. Type exports do not count.
 */
export const oneExport: Rule = {
	meta: {
		type: "problem",
		messages: {
			multiple: "This file has {{count}} value exports. At most one is allowed.",
			wildcard: "export * is not allowed. Name each value export explicitly.",
		},
	},

	create(context) {
		return countValueExports(
			(count, node) => {
				if (count > 1) context.report({ node, messageId: "multiple", data: { count } });
			},
			(node) => context.report({ node, messageId: "wildcard" }),
		);
	},
};
