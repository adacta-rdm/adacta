/**
 * Returns the file that a test tests. A test `X/__tests__/name.test.ts` tests
 * `X/name.ts` or `X/name.tsx`. For example, `app/lib/__tests__/dates.test.ts`
 * tests `app/lib/dates.ts`. A test without such a file returns undefined.
 */
export function subjectOf(path: string, paths: Set<string>): string | undefined {
	const match = /^(.*)\/__tests__\/(.+)\.test\.tsx?$/.exec(path);
	if (!match) return undefined;

	const [, directory, name] = match;
	return [`${directory}/${name}.ts`, `${directory}/${name}.tsx`].find((each) => paths.has(each));
}
