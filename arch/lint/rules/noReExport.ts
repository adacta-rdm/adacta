import type { Rule } from "../Rule.ts";

/**
 * A file does not pass on values from another file. For example,
 * `export { a } from "./other"` is reported. Callers import from the file that
 * defines the value. Re-exported types are allowed.
 */
export const noReExport: Rule = {
	meta: {
		type: "problem",
		messages: {
			reExport:
				'This file passes on a value from another file. Callers import the file that defines the value. Remove this export and change the callers. See "No re-exports" in CONVENTIONS.md.',
		},
	},

	create(context) {
		return {
			ExportAllDeclaration(node) {
				if (node.exportKind !== "type") context.report({ node, messageId: "reExport" });
			},
			ExportNamedDeclaration(node) {
				if (!node.source || node.exportKind === "type") return;

				if (node.specifiers.some((specifier) => specifier.exportKind !== "type")) {
					context.report({ node, messageId: "reExport" });
				}
			},
		};
	},
};
