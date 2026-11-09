import type { Rule } from "../Rule.ts";

/**
 * A module does not pass on values from another file. For example,
 * `export { a } from "./other"` is reported. Callers import from the file that
 * defines the value. Re-exported types are allowed.
 */
export const noReExport: Rule = {
	meta: {
		type: "problem",
		messages: {
			reExport: "A module does not re-export values. Import from the file that defines the value.",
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
