/**
 * Checks the shape of every source file. `shape.ts` selects the checks from a
 * file's path class, so no home can fall through without a shape rule.
 */
import { expect, test } from "bun:test";
import { resolve } from "node:path";

import { findShapeProblems, type ShapeCheck } from "./conventions/checks.ts";
import type { SourceFile } from "./graph/SourceFile.ts";
import { readSourceGraph } from "./graph/readSourceGraph.ts";
import { shapeChecks } from "./shape.ts";
import { runsCheck } from "./switched-off.ts";

const root = resolve(import.meta.dir, "..");

test("every file has the shape of its class", () => {
	const files = readSourceGraph(root);

	const problems = findShapeProblems(files, checksThatRun);

	expect(problems).toEqual([]);
});

// A shape rule is switched off as a whole, so its findings drop out.
function checksThatRun(file: SourceFile): ShapeCheck[] {
	return shapeChecks(file).map(
		(check) => (each) => check(each).filter(({ rule }) => runsCheck(rule)),
	);
}
