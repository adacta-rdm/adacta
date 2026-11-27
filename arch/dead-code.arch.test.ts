/**
 * Checks that no file is dead code. The rule is in `dead-code/dead-files.ts`.
 * The classes in `kinds/` state which of them the framework or a tool loads.
 */
import { expect } from "bun:test";
import { resolve } from "node:path";

import { checkNames } from "./check-names.ts";
import { findDeadFiles } from "./dead-code/dead-files.ts";
import { readSourceGraph } from "./graph/readSourceGraph.ts";
import { testCheck } from "./test-check.ts";

testCheck(checkNames.deadCode, () => {
	const files = readSourceGraph(resolve(import.meta.dir, ".."));

	const dead = findDeadFiles(files);

	expect(dead).toEqual([]);
});
