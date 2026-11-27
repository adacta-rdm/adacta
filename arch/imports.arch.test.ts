/**
 * Checks that each layer imports only the layers it may know. The rule is in
 * `imports/import-rules.ts`. oxlint checks import cycles.
 */
import { expect } from "bun:test";
import { resolve } from "node:path";

import { checkNames } from "./check-names.ts";
import { readSourceGraph } from "./graph/readSourceGraph.ts";
import { findLayerBreaks } from "./imports/import-rules.ts";
import { testCheck } from "./test-check.ts";

testCheck(checkNames.layers, () => {
	const files = readSourceGraph(resolve(import.meta.dir, ".."));

	const breaks = findLayerBreaks(files);

	expect(breaks).toEqual([]);
});
