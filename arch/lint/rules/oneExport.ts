import type { Rule } from "../Rule.ts";
import { collectValueExports } from "../collectValueExports.ts";

/**
 * A file has at most one value export. For example,
 * `export const a = 1, b = 2` is reported. Type exports do not count.
 */
export const oneExport: Rule = {
	meta: {
		type: "problem",
		messages: {
			multiple:
				'This file has {{count}} value exports. Outside lib/ and app/lib/ a file has one. Give each export its own file. A helper that only this file needs becomes private, or moves to internal/ when a test needs it. See "Several exports name a topic" in CONVENTIONS.md.',
			wildcard: "export * is not allowed. Name each value export explicitly.",
		},
	},

	create(context) {
		return collectValueExports(
			(names, node) => {
				if (names.length > 1)
					context.report({ node, messageId: "multiple", data: { count: names.length } });
			},
			(node) => context.report({ node, messageId: "wildcard" }),
		);
	},
};
