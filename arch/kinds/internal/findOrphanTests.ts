import type { SourceFile } from "../../graph/SourceFile.ts";
import { isTestCode } from "./isTestCode.ts";
import { subjectOf } from "./subjectOf.ts";

/**
 * Returns a message for each test in `app/` or `lib/` without a file that it
 * tests. A helper or a fixture in `__tests__/` is no test. For example,
 * `lib/tsrc/src/__tests__/fixtures/types.ts`. A file that ends in `.spec.ts` is a
 * test with the wrong suffix.
 */
export function findOrphanTests(files: SourceFile[]): string[] {
	const paths = new Set(files.map(({ path }) => path));

	return files
		.filter(({ path }) => isTestCode(path) && /^(app|lib)\//.test(path))
		.filter(({ path }) => /\.(test|spec)\.tsx?$/.test(path))
		.filter(({ path }) => !subjectOf(path, paths))
		.map(
			({ path }) =>
				`${path}: A test is located in __tests__/ beside the file it tests and is named after it. For example, app/lib/__tests__/dates.test.ts tests app/lib/dates.ts. Rename the test after its file, or move it beside that file.`,
		);
}
