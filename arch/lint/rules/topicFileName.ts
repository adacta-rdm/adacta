import type { Rule } from "../Rule.ts";
import { collectValueExports } from "../collectValueExports.ts";
import { fileStem } from "../fileStem.ts";

/**
 * A file with several value exports has a topic as its name, in kebab case.
 * For example, `pidHistory.ts` with two exports is reported. `pid-history.ts`
 * is not.
 */
export const topicFileName: Rule = {
	meta: {
		type: "problem",
		messages: {
			notKebab:
				'This file has {{count}} exports, so its name is a topic in kebab case. Rename it, for example to "{{suggestion}}". If only one export is public, make the others private or move them to internal/, and name the file after the export. See "Several exports name a topic" in CONVENTIONS.md.',
		},
	},

	create(context) {
		return collectValueExports((names, node) => {
			const stem = fileStem(context.filename);
			if (names.length < 2 || /^[a-z0-9]+(-[a-z0-9]+)*$/.test(stem)) return;

			const suggestion = stem
				.replace(/([a-z0-9])([A-Z])/g, "$1-$2")
				.replace(/([A-Z]+)([A-Z][a-z])/g, "$1-$2")
				.toLowerCase();

			context.report({
				node,
				messageId: "notKebab",
				data: { count: names.length, suggestion },
			});
		});
	},
};
