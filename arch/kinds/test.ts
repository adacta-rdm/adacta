/**
 * A test is located in `__tests__/` beside the file that it tests, or it is an
 * end-to-end test. The test runner loads it, and it has no shape. Neither
 * counts as an importer, because a test may import a private file, and a file
 * that only test code uses is dead.
 */
import type { FileKind } from "../file-kind.ts";
import { findOrphanTests } from "./internal/findOrphanTests.ts";
import { isTestFile } from "./internal/isTestFile.ts";

export const kind = {
	name: "test" as const,
	placement: "test",
	owns: isTestFile,
	shapeChecks: [],
	entryPoint: true,
	rules: [
		{
			name: "every test is named after a file beside its __tests__ directory",
			find: findOrphanTests,
		},
	],
} satisfies FileKind;
