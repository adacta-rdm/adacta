/**
 * Checks each kind on the files of the repository: where its files are
 * located and the rules of the kind. The entries in `kinds/` state both. For
 * example, `kinds/service.ts` states that only the service container creates a
 * service. Every file has the shape of its class in `conventions.arch.test.ts`.
 */
import { describe, expect } from "bun:test";
import { resolve } from "node:path";

import { locationCheck } from "./check-names.ts";
import { readSourceGraph } from "./graph/readSourceGraph.ts";
import { movesOf, placeFiles } from "./placement/placeFiles.ts";
import { kinds } from "./registry.ts";
import { testCheck } from "./test-check.ts";

const root = resolve(import.meta.dir, "..");

const checked = kinds.filter(
	({ placement, home, rules }) => (placement === "anchored" && home) || rules,
);

describe.each(checked)("$name", ({ name, placement, home, detects, rules = [] }) => {
	if (placement === "anchored" && home)
		testCheck(locationCheck(name, home), () => {
			const files = readSourceGraph(root);

			const locations = placeFiles(files);

			const paths = files.filter((file) => detects?.(file)).map(({ path }) => path);
			expect(movesOf(locations, paths)).toEqual([]);
		});

	for (const { name: rule, find } of rules) {
		testCheck(rule, () => {
			const files = readSourceGraph(root);

			const problems = find(files);

			expect(problems).toEqual([]);
		});
	}
});
