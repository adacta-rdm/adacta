/**
 * Whether a path is a test file: in `__tests__/`, or ending in `.test.ts` or
 * `.e2e.ts`. For example, `app/lib/__tests__/dates.test.ts`.
 */
export function isTestFile(path: string): boolean {
	return /(^|\/)__tests__\//.test(path) || /\.(test|e2e)\.tsx?$/.test(path);
}
