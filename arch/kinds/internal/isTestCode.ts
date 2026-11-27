import { within } from "../../file-kind.ts";
import { isTestFile } from "./isTestFile.ts";
import { testUtilsHome } from "./testUtilsHome.ts";

/**
 * Whether a path is test code: a test or the support code of tests. For
 * example, `app/lib/__tests__/dates.test.ts` and `app/testUtils/api.ts`.
 */
export function isTestCode(path: string): boolean {
	return isTestFile(path) || within(path, testUtilsHome);
}
