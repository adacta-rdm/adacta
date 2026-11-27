import { basename, dirname } from "node:path";

/**
 * Returns the location of a test in `__tests__/` beside its subject. For
 * example, a test `app/lib/__tests__/dates.test.ts` of `app/components/dates.ts`
 * belongs in `app/components/__tests__/dates.test.ts`.
 */
export function testLocation(test: string, subject: string): string {
	return `${dirname(subject)}/__tests__/${basename(test)}`;
}
