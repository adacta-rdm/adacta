import type { SourceFile } from "~/arch/graph/SourceFile.ts";

/**
 * Returns a source file for the test of a check. A test passes only the values
 * that its case is about.
 */
export function sourceFile(path: string, values: Partial<SourceFile> = {}): SourceFile {
	return { path, valueExports: ["value"], imports: [], ...values };
}
