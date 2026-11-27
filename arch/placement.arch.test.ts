/**
 * Checks that every file is located where its kind or its importers place it.
 * The rules are in `placement/placeFiles.ts`.
 */
import { expect } from "bun:test";
import { resolve } from "node:path";

import { checkNames } from "./check-names.ts";
import { readSourceGraph } from "./graph/readSourceGraph.ts";
import { movesOf, placeFiles } from "./placement/placeFiles.ts";
import { testCheck } from "./test-check.ts";

const root = resolve(import.meta.dir, "..");

testCheck(checkNames.placement, () => {
	const files = readSourceGraph(root);

	const locations = placeFiles(files);

	const paths = files.map(({ path }) => path);
	expect(movesOf(locations, paths)).toEqual([]);
});
