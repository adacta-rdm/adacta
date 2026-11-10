import { basename } from "node:path";

/**
 * Returns a file name without its directories and extension. For example,
 * `app/lib/dates.ts` returns `dates`.
 */
export function fileStem(path: string) {
	return basename(path).replace(/\.tsx?$/, "");
}
