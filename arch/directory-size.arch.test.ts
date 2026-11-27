/**
 * Checks that no directory holds more than 20 source files. A reader can then
 * take in a directory listing at a glance. Tests are not counted, because a
 * test moves with the file it tests.
 */
import { expect } from "bun:test";
import { dirname, resolve } from "node:path";

import { checkNames } from "./check-names.ts";
import { readSourceGraph } from "./graph/readSourceGraph.ts";
import { isTestCode } from "./kinds/internal/isTestCode.ts";
import { kinds } from "./registry.ts";
import { testCheck } from "./test-check.ts";

const maximum = 20;

// A home without topic directories cannot be split. For example, the file name
// of a route is its URL, so the number of routes follows from the pages.
const exempt = new Set<string>(
	kinds.flatMap(({ home, topicDirectories }) => (home && topicDirectories === false ? [home] : [])),
);

testCheck(checkNames.directorySize, () => {
	const root = resolve(import.meta.dir, "..");
	const counts = new Map<string, number>();

	for (const { path } of readSourceGraph(root)) {
		if (isTestCode(path)) continue;
		const directory = dirname(path);
		counts.set(directory, (counts.get(directory) ?? 0) + 1);
	}

	const tooLarge = [...counts]
		.filter(([directory, count]) => count > maximum && !exempt.has(directory))
		.sort(([, a], [, b]) => b - a)
		.map(([directory, count]) => `${directory}: ${count} files`);

	expect(
		tooLarge,
		`These directories hold more than ${maximum} source files. Move files that belong together into a subdirectory named after their topic. For example, the PID* files in app/components/ belong in app/components/pid/.`,
	).toEqual([]);
});
